import {
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { FastifyReply } from 'fastify';
import { DomainException } from '@commons/exceptions/domain-exception';

@Catch()
export class ResponseErrorFormatInterceptor implements ExceptionFilter {
  private readonly logger = new Logger(ResponseErrorFormatInterceptor.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();

    if (exception instanceof HttpException) {
      return response.status(exception.getStatus()).send(exception.getResponse());
    }

    if (exception instanceof DomainException) {
      return response.status(400).send({
        message: exception.message,
        code: exception.code,
      });
    }

    const internalError = new InternalServerErrorException();
    return response.status(internalError.getStatus()).send(internalError.getResponse());
  }
}
