import type { Options } from 'pino-http';

export function loggerOptions(): Options {
  return {
    level: 'info',
    ...(process.env.NODE_ENV === 'production'
      ? {}
      : {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              singleLine: true,
            },
          },
        }),
    redact: { paths: ['req.headers.authorization'], remove: true },
    serializers: {
      req: (req) => ({ id: req.id, method: req.method }),
      res: (res) => ({ statusCode: res.statusCode }),
      err: (err) => ({ type: err.type }),
    },
  };
}
