import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { ClassBook } from '../models';

let libraryTableSynced = false;

async function ensureLibraryTable() {
  if (libraryTableSynced) return;
  await ClassBook.sync();
  libraryTableSynced = true;
}

function formatBookMeta(book: ClassBook) {
  const plain = book.get({ plain: true }) as any;
  delete plain.fileData;
  return {
    ...plain,
    file_url: plain.externalUrl || (plain.fileName ? `/api/library/file/${plain.id}` : null),
  };
}

export const getClassBooks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureLibraryTable();
    const { classId } = req.params;
    const books = await ClassBook.findAll({
      where: { classId },
      attributes: { exclude: ['fileData'] },
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({ success: true, data: books.map(formatBookMeta) });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch class books' });
  }
};

export const getPersonalBooks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureLibraryTable();
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }
    const books = await ClassBook.findAll({
      where: { classId: null, uploadedBy: userId },
      attributes: { exclude: ['fileData'] },
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({ success: true, data: books.map(formatBookMeta) });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch personal books' });
  }
};

export const uploadBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureLibraryTable();
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Not authenticated' });
      return;
    }

    const { title, author, category, classId, fileName, mimeType, fileData, externalUrl } = req.body;
    if (!title || !String(title).trim()) {
      res.status(400).json({ success: false, message: 'Book title is required' });
      return;
    }

    if (!fileData && !externalUrl) {
      res.status(400).json({ success: false, message: 'Please upload a file or provide an external URL' });
      return;
    }

    let cleanedBase64: string | null = null;
    let fileSize: number | null = null;

    if (fileData) {
      const raw = String(fileData);
      cleanedBase64 = raw.includes(',') ? raw.split(',')[1] : raw;
      fileSize = Buffer.byteLength(cleanedBase64, 'base64');
      if (fileSize > 4 * 1024 * 1024) {
        res.status(400).json({ success: false, message: 'File size must be 4 MB or less' });
        return;
      }
    }

    const book = await ClassBook.create({
      classId: classId || null,
      uploadedBy: userId,
      title: String(title).trim(),
      author: author ? String(author).trim() : null,
      category: category ? String(category).trim() : 'Reading',
      fileName: fileName ? String(fileName).trim() : null,
      mimeType: mimeType ? String(mimeType).trim() : 'application/pdf',
      fileSize,
      fileData: cleanedBase64,
      externalUrl: externalUrl ? String(externalUrl).trim() : null,
    });

    res.status(201).json({ success: true, data: formatBookMeta(book) });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to upload book' });
  }
};

export const getBookFile = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureLibraryTable();
    const id = String(req.params.id);
    const book = await ClassBook.findByPk(id);
    if (!book) {
      res.status(404).json({ success: false, message: 'Book not found' });
      return;
    }

    if (book.externalUrl && !book.fileData) {
      res.redirect(book.externalUrl);
      return;
    }

    if (!book.fileData) {
      res.status(404).json({ success: false, message: 'No file attached to this book' });
      return;
    }

    const buffer = Buffer.from(book.fileData, 'base64');
    res.setHeader('Content-Type', book.mimeType || 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${(book.fileName || 'book.pdf').replace(/"/g, '')}"`
    );
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to serve file' });
  }
};

export const deleteBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureLibraryTable();
    const id = String(req.params.id);
    const book = await ClassBook.findByPk(id);
    if (!book) {
      res.status(404).json({ success: false, message: 'Book not found' });
      return;
    }

    if (req.user?.role !== 'admin' && book.uploadedBy !== req.user?.id) {
      res.status(403).json({ success: false, message: 'Not authorized to delete this book' });
      return;
    }

    await book.destroy();
    res.status(200).json({ success: true, message: 'Book deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to delete book' });
  }
};
