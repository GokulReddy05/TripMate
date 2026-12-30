import express from 'express'
import { HttpError } from './errors.js'

const MB = 1024 * 1024
const MAX_FILE_MB = 10

// How each kind of file starts. The name and type a browser sends can be wrong
// or faked, so only the content counts.
const fileTypes = [
  { mimeType: 'application/pdf', extension: 'pdf', start: '%PDF-' },
  { mimeType: 'image/jpeg', extension: 'jpg', start: '\xFF\xD8\xFF' },
  { mimeType: 'image/png', extension: 'png', start: '\x89PNG\r\n\x1A\n' },
]

function wrongFile(message) {
  return new HttpError(400, 'invalid_file', message)
}

async function readForm(req, res, next) {
  let form

  try {
    form = await new Response(req.body, {
      headers: { 'Content-Type': req.get('Content-Type') },
    }).formData()
  } catch {
    throw wrongFile('Choose a file to upload.')
  }

  const { file, ...fields } = Object.fromEntries(form)

  if (!(file instanceof Blob) || file.size === 0) {
    throw wrongFile('Choose a file to upload.')
  }

  if (file.size > MAX_FILE_MB * MB) {
    throw new HttpError(
      413,
      'file_too_large',
      `This file is too large. It can have up to ${MAX_FILE_MB} MB.`
    )
  }

  const bytes = Buffer.from(await file.arrayBuffer())
  const type = fileTypes.find(({ start }) =>
    bytes.subarray(0, start.length).equals(Buffer.from(start, 'latin1'))
  )

  if (!type) throw wrongFile('Choose a PDF, JPG or PNG file.')

  req.file = { bytes, mimeType: type.mimeType, extension: type.extension }
  req.body = fields
  next()
}

// Reads a form with one file into req.file, and its other fields into req.body.
// The limit has some room for those fields.
export const readUpload = [
  express.raw({ type: 'multipart/form-data', limit: (MAX_FILE_MB + 1) * MB }),
  readForm,
]
