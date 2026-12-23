import { Response } from 'express';
import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import { Op } from 'sequelize';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  Assignment,
  Attendance,
  Class,
  Enrollment,
  Quiz,
  QuizAttempt,
  Submission,
  User,
} from '../models';

/**
 * Helper to draw a clean PDF table with shaded header, alternating row fill, and automatic page breaks.
 */
function drawPdfTable(
  doc: PDFKit.PDFDocument,
  headers: string[],
  colWidths: number[],
  rows: string[][],
  alignments?: Array<'left' | 'center' | 'right'>
) {
  const startX = 48;
  const totalWidth = colWidths.reduce((s, w) => s + w, 0);
  const headerHeight = 22;
  const rowHeight = 20;

  const drawHeader = (y: number) => {
    doc.rect(startX, y, totalWidth, headerHeight).fill('#092B2B');
    let x = startX;
    headers.forEach((h, i) => {
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(h, x + 6, y + 6, {
          width: colWidths[i] - 12,
          align: alignments?.[i] || 'left',
          ellipsis: true,
          lineBreak: false,
        });
      x += colWidths[i];
    });
    return y + headerHeight;
  };

  if (doc.y + headerHeight + rowHeight > 760) {
    doc.addPage();
    doc.y = 48;
  }

  let y = drawHeader(doc.y);

  rows.forEach((row, rIdx) => {
    if (y + rowHeight > 770) {
      doc.addPage();
      y = drawHeader(48);
    }

    if (rIdx % 2 === 1) {
      doc.rect(startX, y, totalWidth, rowHeight).fill('#F6FAF8');
    } else {
      doc.rect(startX, y, totalWidth, rowHeight).fill('#FFFFFF');
    }

    doc
      .moveTo(startX, y + rowHeight)
      .lineTo(startX + totalWidth, y + rowHeight)
      .strokeColor('#E5E7EB')
      .lineWidth(0.5)
      .stroke();

    let x = startX;
    row.forEach((cell, i) => {
      doc
        .fillColor('#1F2937')
        .font(i === 0 ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(8.5)
        .text(cell ?? '', x + 6, y + 5.5, {
          width: colWidths[i] - 12,
          align: alignments?.[i] || 'left',
          ellipsis: true,
          lineBreak: false,
        });
      x += colWidths[i];
    });

    y += rowHeight;
  });

  doc.y = y + 10;
}

const WEEKDAY_MAP: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

/**
 * Computes the 7-day weekly window starting from the most recent class held day
 * (inclusive of the held day through held day + 6 days).
 */
function getClassWeekWindow(scheduleDays?: string[] | null, refDate = new Date()) {
  const today = new Date(refDate);
  today.setHours(0, 0, 0, 0);

  const dayNums = Array.isArray(scheduleDays)
    ? scheduleDays
        .map((d) => WEEKDAY_MAP[String(d).trim().toLowerCase()])
        .filter((n) => n !== undefined)
    : [];

  let start = new Date(today);
  if (dayNums.length > 0) {
    const todayDow = today.getDay();
    let minDiff = 7;
    for (const d of dayNums) {
      const diff = (todayDow - d + 7) % 7;
      if (diff < minDiff) minDiff = diff;
    }
    start.setDate(today.getDate() - minDiff);
  } else {
    start.setDate(today.getDate() - 6);
  }

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  const fmt = (dt: Date) =>
    dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return {
    start,
    end,
    label: `${fmt(start)} – ${fmt(end)} (7 Days)`,
  };
}

/**
 * GET /api/reports/student/:studentId/pdf
 * Generates a downloadable tabular Term Report Card PDF for an individual student
 */
export const generateStudentReportCardPdf = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { studentId } = req.params;
    const { classId } = req.query;

    if (typeof studentId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid student ID' });
      return;
    }

    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const isAllowed =
      req.user.role === 'admin' ||
      req.user.role === 'teacher' ||
      req.user.id === studentId;

    if (!isAllowed) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to download this report card.',
      });
      return;
    }

    const student = await User.findByPk(studentId, {
      attributes: ['id', 'name', 'email', 'role'],
    });

    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }

    const enrollmentWhere: any = { studentId };
    if (typeof classId === 'string' && classId) {
      enrollmentWhere.classId = classId;
    }

    const allEnrollments = await Enrollment.findAll({
      where: enrollmentWhere,
      include: [
        {
          model: Class,
          as: 'class',
          include: [{ model: User, as: 'teacher', attributes: ['name'] }],
        },
      ],
    });

    const enrollments =
      typeof classId === 'string' && classId
        ? allEnrollments
        : allEnrollments.filter((e: any) => e.class && e.class.isActive !== false);

    const enrolledClassIds = enrollments
      .map((e: any) => e.class?.id || e.classId)
      .filter(Boolean);

    const attendanceWhere: any = { studentId };
    if (typeof classId === 'string' && classId) {
      attendanceWhere.classId = classId;
    } else if (enrolledClassIds.length > 0) {
      attendanceWhere.classId = { [Op.in]: enrolledClassIds };
    }

    const [attendanceRows, assignments, submissions, quizAttempts] = await Promise.all([
      enrolledClassIds.length > 0
        ? Attendance.findAll({ where: attendanceWhere })
        : Promise.resolve([]),
      enrolledClassIds.length > 0
        ? Assignment.findAll({
            where: {
              classId: { [Op.in]: enrolledClassIds },
              studentId: null,
              isActive: true,
            },
            order: [['createdAt', 'DESC']],
          })
        : Promise.resolve([]),
      Submission.findAll({ where: { studentId } }),
      QuizAttempt.findAll({
        where: { studentId },
        include: [{ model: Quiz, as: 'quiz', attributes: ['id', 'title', 'totalPoints', 'classId'] }],
        order: [['createdAt', 'DESC']],
      }),
    ]);

    const totalAttendance = attendanceRows.length;
    const presentCount = attendanceRows.filter(
      (a) => a.status === 'present' || a.status === 'late'
    ).length;
    const attendanceRate =
      totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 100;

    const subMap = new Map<string, any>();
    for (const s of submissions) {
      subMap.set(s.get('assignmentId') as string, s);
    }

    const completedAssignments = assignments.filter((a) =>
      subMap.has(a.get('id') as string)
    ).length;
    const assignmentRate =
      assignments.length > 0
        ? Math.round((completedAssignments / assignments.length) * 100)
        : 0;

    const filteredQuizzes =
      typeof classId === 'string' && classId
        ? quizAttempts.filter((q: any) => q.quiz?.classId === classId)
        : quizAttempts.filter((q: any) => enrolledClassIds.includes(q.quiz?.classId));

    const quizPercentages = filteredQuizzes.map((q: any) => {
      if (q.percentage !== undefined && q.percentage !== null) {
        return Math.round(Number(q.percentage));
      }
      const score = Number(q.score ?? 0);
      const total = Number(q.quiz?.totalPoints || q.totalPoints || 100);
      return total > 0 ? Math.round((score / total) * 100) : 0;
    });
    const avgQuizPct =
      quizPercentages.length > 0
        ? Math.round(
            quizPercentages.reduce((sum, p) => sum + p, 0) / quizPercentages.length
          )
        : 0;

    const safeName = (student.name || 'student')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="al-muallim-report-card-${safeName}.pdf"`
    );

    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    doc.pipe(res);

    // Header Banner
    doc.rect(48, 40, 499, 76).fill('#092B2B');
    doc
      .fillColor('#FFFFFF')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text("Al-Mu'allim Academy", 66, 56);
    doc
      .fillColor('#BDF3DF')
      .fontSize(11)
      .font('Helvetica')
      .text('Official Student Term Report Card', 66, 82);
    doc
      .fillColor('#FFFFFF')
      .fontSize(9)
      .text(
        `Issued: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`,
        400,
        62,
        { width: 130, align: 'right' }
      );

    // Student Info
    doc.y = 132;
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Student Information', 48);
    doc.moveDown(0.3);
    doc
      .fontSize(9.5)
      .font('Helvetica')
      .fillColor('#333333')
      .text(`Name: ${student.name}    |    Email: ${student.email}    |    Active Classes: ${enrollments.length}`);

    doc.moveDown(0.8);

    // Summary Metrics Row
    const boxY = doc.y;
    const boxWidth = 158;
    const metrics = [
      { label: 'ATTENDANCE RATE', value: `${attendanceRate}%`, sub: `${presentCount}/${totalAttendance} present` },
      { label: 'CLASS ASSIGNMENTS', value: `${assignmentRate}%`, sub: `${completedAssignments}/${assignments.length} tracked` },
      { label: 'QUIZ AVERAGE', value: `${avgQuizPct}%`, sub: `${filteredQuizzes.length} attempt(s)` },
    ];

    metrics.forEach((m, idx) => {
      const x = 48 + idx * (boxWidth + 12);
      doc.roundedRect(x, boxY, boxWidth, 60, 6).fillAndStroke('#F4FBF8', '#D1FAE5');
      doc.fillColor('#0A6C4C').fontSize(8).font('Helvetica-Bold').text(m.label, x + 12, boxY + 9);
      doc.fillColor('#092B2B').fontSize(17).font('Helvetica-Bold').text(m.value, x + 12, boxY + 22);
      doc.fillColor('#555555').fontSize(8).font('Helvetica').text(m.sub, x + 12, boxY + 44);
    });

    doc.y = boxY + 76;

    // 1. Enrolled Classrooms Table
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Enrolled Classrooms', 48);
    doc.moveDown(0.4);
    if (enrollments.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No active enrolled classes recorded.');
      doc.moveDown(0.6);
    } else {
      const classRows = enrollments.map((e: any) => {
        const c = e.class;
        return [
          c?.name || 'Class',
          c?.classCode || 'N/A',
          c?.teacher?.name || 'Instructor',
          c?.academicYear || '2026-2027',
          c?.isActive === false ? 'Archived' : 'Active',
        ];
      });
      drawPdfTable(
        doc,
        ['Classroom', 'Code', 'Instructor', 'Year', 'Status'],
        [175, 65, 130, 74, 55],
        classRows,
        ['left', 'center', 'left', 'center', 'center']
      );
    }

    // 2. Class Assignments Table (Weekly from class held day, 7-day window)
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Class Assignments (Weekly Performance)', 48);
    if (enrollments.length === 1 && (enrollments[0] as any)?.class) {
      const win = getClassWeekWindow((enrollments[0] as any).class.scheduleDays);
      doc
        .fontSize(8.5)
        .font('Helvetica')
        .fillColor('#0A6C4C')
        .text(`Weekly Window: ${win.label}`, 48);
    }
    doc.moveDown(0.4);
    if (assignments.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No active class assignments recorded.');
      doc.moveDown(0.6);
    } else {
      const classMap = new Map<string, any>();
      enrollments.forEach((e: any) => {
        if (e.class?.id) classMap.set(e.class.id, e.class);
      });

      const assignmentRows = assignments.slice(0, 20).map((a: any) => {
        const aid = a.get('id');
        const cid = a.get('classId');
        const clsObj = classMap.get(cid);
        const win = getClassWeekWindow(clsObj?.scheduleDays);
        const sub = subMap.get(aid);
        const subAt = sub ? new Date(sub.get('submittedAt') || sub.get('updatedAt')) : null;
        const inWeek = subAt ? subAt >= win.start && subAt <= win.end : false;
        const subGrade = sub ? sub.get('grade') : null;
        const statusText = sub ? (inWeek ? 'Done (This Week)' : 'Submitted (Prev)') : 'Pending';
        const gradeText =
          subGrade !== null && subGrade !== undefined ? `${subGrade}` : '—';
        return [
          a.get('title') || 'Untitled',
          clsObj?.name || 'Class',
          ((a.get('type') as string) || 'standard').toUpperCase(),
          statusText,
          gradeText,
        ];
      });

      drawPdfTable(
        doc,
        ['Assignment', 'Classroom', 'Type', 'Weekly Status', 'Grade'],
        [165, 125, 62, 92, 55],
        assignmentRows,
        ['left', 'left', 'center', 'center', 'center']
      );
    }

    // 3. Quiz Assessments Table
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Quiz Assessments', 48);
    doc.moveDown(0.4);
    if (filteredQuizzes.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No quiz attempts recorded.');
    } else {
      const quizRows = filteredQuizzes.slice(0, 12).map((q: any) => {
        const score = Number(q.score ?? 0);
        const total = Number(q.quiz?.totalPoints || q.totalPoints || 100);
        const pct =
          q.percentage !== undefined && q.percentage !== null
            ? Math.round(Number(q.percentage))
            : total > 0
              ? Math.round((score / total) * 100)
              : 0;
        return [
          q.quiz?.title || 'Quiz',
          `${score} / ${total}`,
          `${pct}%`,
          q.isPassed === false ? 'Needs Review' : 'Passed',
        ];
      });

      drawPdfTable(
        doc,
        ['Quiz Title', 'Score', 'Percentage', 'Result'],
        [255, 80, 80, 84],
        quizRows,
        ['left', 'center', 'center', 'center']
      );
    }

    // Footer Sign-off
    if (doc.y + 50 > 780) {
      doc.addPage();
      doc.y = 60;
    }
    const signY = Math.min(doc.y + 24, 750);
    doc.moveTo(48, signY).lineTo(220, signY).strokeColor('#AAAAAA').lineWidth(0.75).stroke();
    doc.moveTo(350, signY).lineTo(547, signY).strokeColor('#AAAAAA').lineWidth(0.75).stroke();
    doc.fontSize(9).fillColor('#555555').text('Class Teacher Signature', 48, signY + 6);
    doc.text('Academy Principal / Admin', 350, signY + 6);

    doc.end();
  } catch (error) {
    console.error('Error generating PDF report card:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate PDF report card',
      });
    }
  }
};

/**
 * GET /api/reports/class/:classId/pdf
 * Generates a downloadable tabular Whole-Class Summary Report PDF for Teachers & Admins
 */
export const generateClassReportPdf = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { classId } = req.params;

    if (typeof classId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
      res.status(403).json({
        success: false,
        message: 'Only teachers and administrators can export class reports.',
      });
      return;
    }

    const cls = await Class.findByPk(classId, {
      include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }],
    });

    if (!cls) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    const [enrollments, attendanceRows, assignments, quizzes] = await Promise.all([
      Enrollment.findAll({
        where: { classId, status: 'active' },
        include: [{ model: User, as: 'student', attributes: ['id', 'name', 'email'] }],
      }),
      Attendance.findAll({ where: { classId } }),
      Assignment.findAll({
        where: { classId, studentId: null, isActive: true },
        attributes: ['id', 'title', 'type'],
      }),
      Quiz.findAll({ where: { classId }, attributes: ['id', 'title', 'totalPoints'] }),
    ]);

    const classWeek = getClassWeekWindow(cls.scheduleDays);
    const assignmentIds = assignments.map((a) => a.get('id') as string);
    const quizIds = quizzes.map((q) => q.get('id') as string);

    const [submissions, quizAttempts] = await Promise.all([
      assignmentIds.length > 0
        ? Submission.findAll({ where: { assignmentId: { [Op.in]: assignmentIds } } })
        : Promise.resolve([]),
      quizIds.length > 0
        ? QuizAttempt.findAll({
            where: { quizId: { [Op.in]: quizIds } },
            include: [{ model: Quiz, as: 'quiz', attributes: ['totalPoints'] }],
          })
        : Promise.resolve([]),
    ]);

    const studentSummaries = enrollments
      .map((e: any) => {
        const st = e.student;
        if (!st) return null;
        const sid = st.id;

        const stAtt = attendanceRows.filter((a: any) => (a.get('studentId') || a.studentId) === sid);
        const stPresent = stAtt.filter((a: any) => {
          const stStatus = a.get('status') || a.status;
          return stStatus === 'present' || stStatus === 'late';
        }).length;
        const attPct = stAtt.length > 0 ? Math.round((stPresent / stAtt.length) * 100) : 100;

        const stWeeklySubs = new Set(
          submissions
            .filter((s: any) => {
              if (s.get('studentId') !== sid) return false;
              const dt = new Date(s.get('submittedAt') || s.get('updatedAt'));
              return dt >= classWeek.start && dt <= classWeek.end;
            })
            .map((s: any) => s.get('assignmentId'))
        );
        const assignPct =
          assignmentIds.length > 0
            ? Math.round((stWeeklySubs.size / assignmentIds.length) * 100)
            : 0;

        const stQuizzes = quizAttempts.filter((q: any) => (q.get('studentId') || q.studentId) === sid);
        const quizPct =
          stQuizzes.length > 0
            ? Math.round(
                stQuizzes.reduce((sum: number, q: any) => {
                  const p =
                    q.percentage !== undefined && q.percentage !== null
                      ? Number(q.percentage)
                      : Number(q.quiz?.totalPoints || 100) > 0
                        ? (Number(q.score ?? 0) / Number(q.quiz?.totalPoints || 100)) * 100
                        : 0;
                  return sum + p;
                }, 0) / stQuizzes.length
              )
            : null;

        return {
          id: sid,
          name: st.name || 'Student',
          attPct,
          attText: stAtt.length > 0 ? `${attPct}% (${stPresent}/${stAtt.length})` : '—',
          assignPct,
          assignText: `${assignPct}% (${stWeeklySubs.size}/${assignmentIds.length})`,
          quizPct,
          quizText: quizPct !== null ? `${quizPct}%` : '—',
          statusText:
            attPct >= 80 && assignPct >= 70
              ? 'On Track'
              : attPct < 60 || (assignmentIds.length > 0 && assignPct < 40)
                ? 'Needs Support'
                : 'Progressing',
        };
      })
      .filter(Boolean) as any[];

    const avgAttendance =
      studentSummaries.length > 0
        ? Math.round(
            studentSummaries.reduce((s, r) => s + r.attPct, 0) / studentSummaries.length
          )
        : 0;
    const avgAssignments =
      studentSummaries.length > 0
        ? Math.round(
            studentSummaries.reduce((s, r) => s + r.assignPct, 0) / studentSummaries.length
          )
        : 0;
    const quizRowsWithScores = studentSummaries.filter((r) => r.quizPct !== null);
    const avgQuiz =
      quizRowsWithScores.length > 0
        ? Math.round(
            quizRowsWithScores.reduce((s, r) => s + r.quizPct, 0) / quizRowsWithScores.length
          )
        : 0;

    const safeClass = (cls.name || 'class').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="al-muallim-class-report-${safeClass}.pdf"`
    );

    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    doc.pipe(res);

    // Header Banner
    doc.rect(48, 40, 499, 76).fill('#092B2B');
    doc
      .fillColor('#FFFFFF')
      .fontSize(20)
      .font('Helvetica-Bold')
      .text("Al-Mu'allim Academy", 66, 56);
    doc
      .fillColor('#BDF3DF')
      .fontSize(11)
      .font('Helvetica')
      .text(`Whole-Class Summary Report — ${cls.name}`, 66, 82);
    doc
      .fillColor('#FFFFFF')
      .fontSize(9)
      .text(
        `Issued: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`,
        400,
        62,
        { width: 130, align: 'right' }
      );

    // Class Info (explicit x=48 so it aligns left cleanly)
    const teacherName = (cls as any).teacher?.name || 'Instructor';
    doc
      .fillColor('#333333')
      .fontSize(9.5)
      .font('Helvetica')
      .text(
        `Class Code: ${cls.classCode}    |    Instructor: ${teacherName}    |    Enrolled Students: ${studentSummaries.length}    |    Year: ${cls.academicYear || '2026-2027'}`,
        48,
        132,
        { width: 499 }
      );

    doc.moveDown(0.8);

    // Class Averages Row
    const boxY = doc.y;
    const boxWidth = 158;
    const metrics = [
      { label: 'CLASS ATTENDANCE AVG', value: `${avgAttendance}%`, sub: `${attendanceRows.length} total records` },
      { label: 'WEEKLY ASSIGNMENTS', value: `${avgAssignments}%`, sub: `${assignmentIds.length} task(s) • 7-day window` },
      { label: 'CLASS QUIZ AVERAGE', value: `${avgQuiz}%`, sub: `${quizIds.length} quiz(zes)` },
    ];

    metrics.forEach((m, idx) => {
      const x = 48 + idx * (boxWidth + 12);
      doc.roundedRect(x, boxY, boxWidth, 60, 6).fillAndStroke('#F4FBF8', '#D1FAE5');
      doc.fillColor('#0A6C4C').fontSize(8).font('Helvetica-Bold').text(m.label, x + 12, boxY + 9);
      doc.fillColor('#092B2B').fontSize(17).font('Helvetica-Bold').text(m.value, x + 12, boxY + 22);
      doc.fillColor('#555555').fontSize(8).font('Helvetica').text(m.sub, x + 12, boxY + 44);
    });

    doc.y = boxY + 76;

    // Section 1: Class Details & Attendance
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Class Details & Student Attendance', 48);
    doc.moveDown(0.4);

    if (studentSummaries.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No active students enrolled in this classroom.');
      doc.moveDown(0.6);
    } else {
      const attRows = studentSummaries.map((st, idx) => [
        `${idx + 1}`,
        st.name,
        st.attText,
        st.statusText,
      ]);

      drawPdfTable(
        doc,
        ['#', 'Student Name', 'Attendance', 'Overall Status'],
        [32, 235, 132, 100],
        attRows,
        ['center', 'left', 'center', 'center']
      );
    }

    // Section 2: Assignments Weekly Performance (7 days from class held day)
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Assignments Weekly Performance', 48);
    doc
      .fontSize(8.5)
      .font('Helvetica')
      .fillColor('#0A6C4C')
      .text(`Weekly Window (from class held day): ${classWeek.label}`, 48);
    doc.moveDown(0.4);

    if (assignments.length === 0 || studentSummaries.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No active assignments in this classroom.');
      doc.moveDown(0.6);
    } else {
      const assignDetailRows: string[][] = [];
      studentSummaries.forEach((st) => {
        assignments.forEach((a: any) => {
          const aid = a.get('id');
          const sub = submissions.find(
            (s: any) => s.get('studentId') === st.id && s.get('assignmentId') === aid
          );
          const subAt = sub ? new Date(sub.get('submittedAt') || sub.get('updatedAt')) : null;
          const inWeek = subAt ? subAt >= classWeek.start && subAt <= classWeek.end : false;
          const grade = sub ? sub.get('grade') : null;
          assignDetailRows.push([
            st.name,
            a.get('title') || 'Untitled',
            ((a.get('type') as string) || 'standard').toUpperCase(),
            sub ? (inWeek ? 'Done (This Week)' : 'Submitted (Prev)') : 'Pending',
            grade !== null && grade !== undefined ? `${grade}` : '—',
          ]);
        });
      });

      drawPdfTable(
        doc,
        ['Student', 'Assignment', 'Type', 'Weekly Status', 'Grade'],
        [120, 170, 62, 92, 55],
        assignDetailRows,
        ['left', 'left', 'center', 'center', 'center']
      );
    }

    // Section 3: Quiz Assessments
    doc.fillColor('#092B2B').fontSize(12).font('Helvetica-Bold').text('Quiz Assessments', 48);
    doc.moveDown(0.4);

    if (quizzes.length === 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#666666').text('No quizzes recorded for this classroom.');
    } else {
      const quizTableRows = quizzes.map((q: any) => {
        const qid = q.get('id');
        const attempts = quizAttempts.filter((qa: any) => (qa.get('quizId') || qa.quizId) === qid);
        const avgQ =
          attempts.length > 0
            ? Math.round(
                attempts.reduce((s: number, qa: any) => {
                  const pct =
                    qa.percentage !== undefined && qa.percentage !== null
                      ? Number(qa.percentage)
                      : Number(q.get('totalPoints') || 100) > 0
                        ? (Number(qa.score ?? 0) / Number(q.get('totalPoints') || 100)) * 100
                        : 0;
                  return s + pct;
                }, 0) / attempts.length
              )
            : 0;
        const passCount = attempts.filter((qa: any) => qa.isPassed !== false).length;
        const passRate = attempts.length > 0 ? `${Math.round((passCount / attempts.length) * 100)}%` : '—';
        return [
          q.get('title') || 'Quiz',
          `${attempts.length}`,
          attempts.length > 0 ? `${avgQ}%` : '—',
          passRate,
        ];
      });

      drawPdfTable(
        doc,
        ['Quiz Title', 'Attempts', 'Avg Score', 'Pass Rate'],
        [265, 78, 78, 78],
        quizTableRows,
        ['left', 'center', 'center', 'center']
      );
    }

    // Footer Sign-off
    if (doc.y + 50 > 780) {
      doc.addPage();
      doc.y = 60;
    }
    const signY = Math.min(doc.y + 24, 750);
    doc.moveTo(48, signY).lineTo(220, signY).strokeColor('#AAAAAA').lineWidth(0.75).stroke();
    doc.moveTo(350, signY).lineTo(547, signY).strokeColor('#AAAAAA').lineWidth(0.75).stroke();
    doc.fontSize(9).fillColor('#555555').text('Class Teacher Signature', 48, signY + 6);
    doc.text('Academy Principal / Admin', 350, signY + 6);

    doc.end();
  } catch (error) {
    console.error('Error generating class report PDF:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate class report PDF',
      });
    }
  }
};

function resolvePeriodWindow(
  scheduleDays?: string[] | null,
  periodParam?: string,
  monthParam?: string
) {
  const period =
    periodParam === 'last_week' || periodParam === 'month' ? periodParam : 'current_week';

  if (period === 'month') {
    const now = new Date();
    let year = now.getFullYear();
    let monthIdx = now.getMonth();
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      const [yStr, mStr] = monthParam.split('-');
      year = Number(yStr);
      monthIdx = Number(mStr) - 1;
    }
    const start = new Date(year, monthIdx, 1, 0, 0, 0, 0);
    const end = new Date(year, monthIdx + 1, 0, 23, 59, 59, 999);
    const daysInPeriod = end.getDate();
    const label = start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    return {
      period,
      start,
      end,
      daysInPeriod,
      label: `${label} (${daysInPeriod} Days)`,
      monthValue: `${year}-${String(monthIdx + 1).padStart(2, '0')}`,
    };
  }

  const currentWin = getClassWeekWindow(scheduleDays);
  if (period === 'last_week') {
    const start = new Date(currentWin.start);
    start.setDate(start.getDate() - 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    const fmt = (dt: Date) =>
      dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return {
      period,
      start,
      end,
      daysInPeriod: 7,
      label: `${fmt(start)} – ${fmt(end)} (7 Days)`,
      monthValue: '',
    };
  }

  return {
    period: 'current_week' as const,
    start: currentWin.start,
    end: currentWin.end,
    daysInPeriod: 7,
    label: currentWin.label,
    monthValue: '',
  };
}

const REPORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function countScheduledDaysInRange(
  start: Date,
  end: Date,
  daysOfWeek: unknown,
  fallbackDays: number
): number {
  if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0 || daysOfWeek.length >= 7) {
    return fallbackDays;
  }
  const allowed = new Set(daysOfWeek.map((d) => String(d)));
  let count = 0;
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  while (cursor <= endDay) {
    if (allowed.has(REPORT_WEEKDAYS[cursor.getDay()])) {
      count += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(1, count);
}

function formatDayValue(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

function computeAssignmentPeriodCell(
  assignment: any,
  studentSubsInPeriod: any[],
  daysInPeriod: number
): { display: string; pct: number } {
  const type = ((assignment.get('type') as string) || 'standard').toLowerCase();
  const titleLower = ((assignment.get('title') as string) || '').toLowerCase();
  const trackerConfig = (assignment.get('trackerConfig') as any) || {};
  const categoryLower = String(trackerConfig.category || '').toLowerCase();
  const trackingType = String(trackerConfig.trackingType || '').toLowerCase();

  // 1. Daily Prayer -> X/35 for week, X/(5*daysInPeriod) for month
  if (type === 'prayer' || categoryLower === 'prayer') {
    const maxPrayers = 5 * daysInPeriod;
    let totalPrayed = 0;
    for (const s of studentSubsInPeriod) {
      const td = (s.get('trackerData') as any) || {};
      const mask = Number(td.prayerMask || 0);
      totalPrayed += [1, 2, 4, 8, 16].filter((bit) => (mask & bit) !== 0).length;
    }
    const pct = maxPrayers > 0 ? Math.min(100, Math.round((totalPrayed / maxPrayers) * 100)) : 0;
    return { display: `${totalPrayed}/${maxPrayers}`, pct };
  }

  // 2. Munkarat / Percentage-tracked -> X%
  if (
    categoryLower.includes('munkarat') ||
    titleLower.includes('munkarat') ||
    trackingType === 'percentage'
  ) {
    if (studentSubsInPeriod.length === 0) {
      return { display: '0%', pct: 0 };
    }
    let pctSum = 0;
    for (const s of studentSubsInPeriod) {
      const td = (s.get('trackerData') as any) || {};
      const val =
        td.percentage !== undefined && td.percentage !== null
          ? Number(td.percentage)
          : td.currentCount !== undefined && td.currentCount !== null
            ? Number(td.currentCount)
            : td.isCompleted
              ? 100
              : 0;
      pctSum += Math.min(100, Math.max(0, val));
    }
    const avgPct = Math.round(pctSum / studentSubsInPeriod.length);
    return { display: `${avgPct}%`, pct: avgPct };
  }

  // 3. Target Count (Zikr / counter) -> fractional days X/7 days (e.g., 50/100 = 0.5)
  const target = Number(trackerConfig.targetCount ?? trackerConfig.target ?? 0);
  if (type === 'zikr' || trackingType === 'counter' || target > 1) {
    const effectiveTarget = target > 0 ? target : 100;
    let daysEquivalent = 0;
    for (const s of studentSubsInPeriod) {
      const td = (s.get('trackerData') as any) || {};
      const count = Number(td.currentCount ?? 0);
      daysEquivalent += Math.min(1, Math.max(0, count / effectiveTarget));
    }
    daysEquivalent = Math.min(daysInPeriod, daysEquivalent);
    const pct = daysInPeriod > 0 ? Math.round((daysEquivalent / daysInPeriod) * 100) : 0;
    return { display: `${formatDayValue(daysEquivalent)}/${daysInPeriod} days`, pct };
  }

  // 4. Done / NotDone -> X/7 days
  let completedDays = 0;
  for (const s of studentSubsInPeriod) {
    const td = (s.get('trackerData') as any) || {};
    if (td.isCompleted !== false) {
      completedDays += 1;
    }
  }
  completedDays = Math.min(daysInPeriod, completedDays);
  const pct = daysInPeriod > 0 ? Math.round((completedDays / daysInPeriod) * 100) : 0;
  return { display: `${completedDays}/${daysInPeriod} days`, pct };
}

async function buildClassAssignmentPerformanceData(
  classId: string,
  periodParam?: string,
  monthParam?: string,
  studentIdFilter?: string
) {
  const cls = await Class.findByPk(classId, {
    include: [{ model: User, as: 'teacher', attributes: ['id', 'name'] }],
  });
  if (!cls) return null;

  const windowInfo = resolvePeriodWindow(cls.scheduleDays, periodParam, monthParam);

  const enrollmentWhere: any = { classId, status: 'active' };
  if (studentIdFilter) {
    enrollmentWhere.studentId = studentIdFilter;
  }

  const [enrollments, assignments] = await Promise.all([
    Enrollment.findAll({
      where: enrollmentWhere,
      include: [{ model: User, as: 'student', attributes: ['id', 'name', 'email'] }],
    }),
    Assignment.findAll({
      where: { classId, studentId: null, isActive: true },
      order: [['createdAt', 'ASC']],
    }),
  ]);

  const assignmentIds = assignments.map((a) => a.get('id') as string);
  const submissions =
    assignmentIds.length > 0
      ? await Submission.findAll({
          where: {
            assignmentId: { [Op.in]: assignmentIds },
            submittedAt: {
              [Op.gte]: windowInfo.start,
              [Op.lte]: windowInfo.end,
            },
          },
        })
      : [];

  const assignmentColumns = assignments.map((a: any) => {
    const tc = (a.get('trackerConfig') as any) || {};
    return {
      id: a.get('id') as string,
      title: a.get('title') as string,
      type: (a.get('type') as string) || 'standard',
      category: tc.category || ((a.get('type') as string) === 'prayer' ? 'Prayer' : (a.get('type') as string) === 'zikr' ? 'Zikr' : 'General'),
      targetCount: tc.targetCount ?? tc.target ?? null,
    };
  });

  const rows = enrollments
    .map((e: any) => {
      const st = e.student;
      if (!st) return null;
      const sid = st.id;

      const cells: Record<string, { display: string; pct: number }> = {};
      let pctSum = 0;

      for (const a of assignments) {
        const aid = a.get('id') as string;
        const tc = (a.get('trackerConfig') as any) || {};
        const scheduledDays = countScheduledDaysInRange(
          windowInfo.start,
          windowInfo.end,
          tc.daysOfWeek,
          windowInfo.daysInPeriod
        );
        const stSubs = submissions.filter(
          (s: any) => s.get('studentId') === sid && s.get('assignmentId') === aid
        );
        const cell = computeAssignmentPeriodCell(a, stSubs, scheduledDays);
        cells[aid] = cell;
        pctSum += cell.pct;
      }

      const overallPct =
        assignments.length > 0 ? Math.round(pctSum / assignments.length) : 0;

      return {
        studentId: sid,
        studentName: st.name || 'Student',
        studentEmail: st.email || '',
        overallPct,
        cells,
      };
    })
    .filter(Boolean) as any[];

  return {
    classInfo: {
      id: cls.id,
      name: cls.name,
      classCode: cls.classCode,
      teacherName: (cls as any).teacher?.name || 'Instructor',
      scheduleDays: cls.scheduleDays || [],
    },
    period: windowInfo,
    assignments: assignmentColumns,
    rows,
  };
}

/**
 * GET /api/reports/class/:classId/performance
 * Returns dynamic assignment-only performance matrix for Teacher Class Details tab
 */
export const getClassAssignmentPerformance = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { classId } = req.params;
    const { period, month } = req.query;

    if (typeof classId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
      res.status(403).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const data = await buildClassAssignmentPerformanceData(
      classId,
      typeof period === 'string' ? period : undefined,
      typeof month === 'string' ? month : undefined
    );

    if (!data) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching class assignment performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load class assignment performance',
    });
  }
};

async function streamPerformanceWorkbook(
  res: Response,
  data: NonNullable<Awaited<ReturnType<typeof buildClassAssignmentPerformanceData>>>,
  filename: string
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Al-Mu'allim Academy";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Assignment Performance');

  // Title & Metadata rows
  sheet.addRow([`Al-Mu'allim Academy — Assignment Performance Report`]);
  sheet.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF092B2B' } };
  sheet.addRow([
    `Classroom: ${data.classInfo.name} (${data.classInfo.classCode})`,
    `Instructor: ${data.classInfo.teacherName}`,
    `Period: ${data.period.label}`,
  ]);
  sheet.getRow(2).font = { bold: true, size: 10, color: { argb: 'FF0A6C4C' } };
  sheet.addRow([]);

  // Dynamic Table Header
  const headers = [
    '#',
    'Student Name',
    ...data.assignments.map((a) => a.title),
    'Overall %',
  ];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF092B2B' },
    };
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  headerRow.height = 24;

  // Data Rows
  data.rows.forEach((r, idx) => {
    const rowValues = [
      idx + 1,
      r.studentName,
      ...data.assignments.map((a) => r.cells[a.id]?.display ?? '—'),
      `${r.overallPct}%`,
    ];
    const row = sheet.addRow(rowValues);
    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 2 ? 'left' : 'center',
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF6FAF8' },
        };
      }
    });
  });

  // Auto-fit column widths
  sheet.columns.forEach((col, i) => {
    let maxLen = headers[i]?.length || 12;
    col.eachCell?.({ includeEmpty: false }, (cell, rowNum) => {
      if (rowNum >= 4) {
        const len = String(cell.value ?? '').length;
        if (len > maxLen) maxLen = len;
      }
    });
    col.width = Math.min(Math.max(maxLen + 4, i === 0 ? 6 : 14), 38);
  });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  await workbook.xlsx.write(res);
  res.end();
}

/**
 * GET /api/reports/class/:classId/excel
 * Downloads whole-class assignment performance as an Excel (.xlsx) file
 */
export const downloadClassPerformanceExcel = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { classId } = req.params;
    const { period, month } = req.query;

    if (typeof classId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
      res.status(403).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const data = await buildClassAssignmentPerformanceData(
      classId,
      typeof period === 'string' ? period : undefined,
      typeof month === 'string' ? month : undefined
    );

    if (!data) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    const safeClass = (data.classInfo.name || 'class').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const suffix = data.period.period === 'month' && data.period.monthValue ? data.period.monthValue : data.period.period;
    await streamPerformanceWorkbook(
      res,
      data,
      `al-muallim-${safeClass}-assignments-${suffix}.xlsx`
    );
  } catch (error) {
    console.error('Error generating class Excel report:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to generate Excel report' });
    }
  }
};

/**
 * GET /api/reports/class/:classId/student/:studentId/excel
 * Downloads an individual student's assignment performance as an Excel (.xlsx) file
 */
export const downloadStudentPerformanceExcel = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { classId, studentId } = req.params;
    const { period, month } = req.query;

    if (typeof classId !== 'string' || typeof studentId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class or student ID' });
      return;
    }

    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'teacher')) {
      res.status(403).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const data = await buildClassAssignmentPerformanceData(
      classId,
      typeof period === 'string' ? period : undefined,
      typeof month === 'string' ? month : undefined,
      studentId
    );

    if (!data) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    const studentName = data.rows[0]?.studentName || 'student';
    const safeStudent = studentName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const suffix = data.period.period === 'month' && data.period.monthValue ? data.period.monthValue : data.period.period;
    await streamPerformanceWorkbook(
      res,
      data,
      `al-muallim-${safeStudent}-assignments-${suffix}.xlsx`
    );
  } catch (error) {
    console.error('Error generating student Excel report:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to generate student Excel report' });
    }
  }
};
