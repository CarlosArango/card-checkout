import { Body, Controller, Inject, Injectable, Post, ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsInt, Min } from 'class-validator';
import { http } from '../../test/http';

interface Greeter {
  greet(): string;
}

const GREETER = 'GREETER';

class CountDto {
  @IsInt()
  @Min(1)
  count!: number;
}

@Injectable()
class Echo {
  constructor(@Inject(GREETER) private readonly greeter: Greeter) {}

  run(count: number): string {
    return `${this.greeter.greet()} x${count}`;
  }
}

@Controller('echo')
class EchoController {
  constructor(private readonly echo: Echo) {}

  @Post()
  post(@Body() body: CountDto): { message: string } {
    return { message: this.echo.run(body.count) };
  }
}

describe('Nest wiring under ts-jest', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EchoController],
      providers: [Echo, { provide: GREETER, useFactory: (): Greeter => ({ greet: () => 'hi' }) }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  afterAll(() => app.close());

  it('injects a factory provider through a token and a class by its metadata', async () => {
    await http(app).post('/echo').send({ count: 2 }).expect(201, { message: 'hi x2' });
  });

  it('rejects an invalid body with the validation pipe', async () => {
    await http(app).post('/echo').send({ count: 0 }).expect(400);
  });
});
