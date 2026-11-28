import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';

export const http = (app: INestApplication) => request(app.getHttpServer() as Server);
