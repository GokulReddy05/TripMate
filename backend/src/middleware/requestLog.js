// Logs the path without its query, cookies or body, which may be private
export function requestLog(req, res, next) {
  const start = performance.now()
  const path = req.baseUrl + req.path

  res.on('finish', () => {
    const duration = Math.round(performance.now() - start)
    console.log(`${req.method} ${path} ${res.statusCode} ${duration}ms`)
  })

  next()
}
