import { createRequire } from 'node:module';
import { dirname } from 'node:path';

import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const require = createRequire(import.meta.url);
const swaggerAssetsPath = dirname(
  require.resolve('swagger-ui-dist/swagger-ui.css'),
);
require.resolve('swagger-ui-dist/swagger-ui-bundle.js');
require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js');
require.resolve('swagger-ui-dist/favicon-32x32.png');
require.resolve('swagger-ui-dist/favicon-16x16.png');

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Locadora API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config), {
    customSwaggerUiPath: swaggerAssetsPath,
    customJsStr:
      `document.head.insertAdjacentHTML('beforeend', '<meta name="viewport" content="width=device-width, initial-scale=1">');`,
  });
}
