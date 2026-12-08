function requestLogger(request, response, next) {
  const startedAt = Date.now();
  const requestPath = request.originalUrl.split("?")[0];

  response.on("finish", () => {
    const elapsedMs = Date.now() - startedAt;
    console.log(
      `[${request.method}] [${requestPath}] [${response.statusCode}] [${elapsedMs} ms]`,
    );
  });

  next();
}

export default requestLogger;
