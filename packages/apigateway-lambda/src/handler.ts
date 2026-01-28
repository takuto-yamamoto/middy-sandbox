import { ParseError } from '@aws-lambda-powertools/parser';
import { ApiGatewayEnvelope } from '@aws-lambda-powertools/parser/envelopes';
import { parser } from '@aws-lambda-powertools/parser/middleware';
import middy from '@middy/core';
import httpCors from '@middy/http-cors';
import httpErrorHandler from '@middy/http-error-handler';
import httpEventNormalizer from '@middy/http-event-normalizer';
import httpHeaderNormalizer from '@middy/http-header-normalizer';
import httpJsonBodyParser from '@middy/http-json-body-parser';
import httpPartialResponse from '@middy/http-partial-response';
import httpResponseSerializer from '@middy/http-response-serializer';
import httpSecurityHeaders from '@middy/http-security-headers';
import createHttpError from 'http-errors';

import {
  type CreateOrderReqBody,
  type CreateOrderRes,
  createOrderReqBodySchema,
} from './schema';

import type { ParsedResult } from '@aws-lambda-powertools/parser/types';
import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

type JsonResponse<TBody> = Omit<APIGatewayProxyResult, 'body'> & {
  body: TBody;
};
type ParsedEvent = ParsedResult<APIGatewayProxyEvent, CreateOrderReqBody> &
  APIGatewayProxyEvent;

const lambdaHandler = async (
  event: ParsedEvent,
): Promise<JsonResponse<CreateOrderRes>> => {
  if (!event.success) {
    throw createHttpError.BadRequest();
  }

  return {
    statusCode: 200,
    body: {
      result: 'success',
      message: 'payment processed correctly',
    },
  };
};

export const handler = middy<ParsedEvent, JsonResponse<unknown>>()
  .use(httpEventNormalizer())
  .use(httpHeaderNormalizer())
  .use(httpJsonBodyParser())
  .use(httpSecurityHeaders())
  .use(
    httpCors({
      origins: [
        'https://app.example.com',
        'https://*.example.com',
        'http://localhost:3000',
      ],
      credentials: true,
      headers: 'Content-Type,Authorization',
      methods: 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      maxAge: 86400,
      disableBeforePreflightResponse: true,
      exposeHeaders: 'X-Request-Id,X-Total-Count',
    }),
  )
  .use(
    httpResponseSerializer({
      serializers: [
        {
          regex: /^application\/json$/,
          serializer: ({ body }) =>
            typeof body === 'string' ? body : JSON.stringify(body),
        },
      ],
      defaultContentType: 'application/json',
    }),
  )
  .use(httpPartialResponse())
  .use(
    parser({
      schema: createOrderReqBodySchema,
      envelope: ApiGatewayEnvelope,
    }),
  )
  .use(httpErrorHandler({ logger: console.log }))
  .handler(lambdaHandler)
  .onError(async (request) => {
    if (request.error instanceof ParseError) {
      throw new createHttpError.BadRequest(request.error.message);
    }
  });
