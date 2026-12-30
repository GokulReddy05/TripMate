import { Router } from 'express'
import {
  createDocument,
  deleteDocument,
  listDocuments,
  openDocument,
} from '../controllers/documentController.js'
import { requireLogin } from '../middleware/auth.js'
import { uploadLimiter } from '../middleware/rateLimits.js'
import { readUpload } from '../middleware/upload.js'
import { validate } from '../middleware/validate.js'
import {
  documentParamsSchema,
  newDocumentSchema,
} from '../schemas/documentSchemas.js'

const params = documentParamsSchema

export const documentRoutes = Router()

documentRoutes.use(requireLogin)

documentRoutes.get('/', listDocuments)
documentRoutes.post(
  '/',
  uploadLimiter,
  readUpload,
  validate({ body: newDocumentSchema }),
  createDocument
)
documentRoutes.get('/:documentId/file', validate({ params }), openDocument)
documentRoutes.delete('/:documentId', validate({ params }), deleteDocument)
