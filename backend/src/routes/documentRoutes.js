import { Router } from 'express'
import { listExpiringDocuments } from '../controllers/documentController.js'
import { requireLogin } from '../middleware/auth.js'

// Documents of all trips. Those of one trip are in tripRoutes.
export const documentRoutes = Router()

documentRoutes.use(requireLogin)

documentRoutes.get('/expiring', listExpiringDocuments)
