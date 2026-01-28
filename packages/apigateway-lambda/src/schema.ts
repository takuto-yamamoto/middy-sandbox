import z from 'zod';

export const createOrderReqBodySchema = z.object({
  id: z.number().positive(),
  description: z.string(),
  items: z.array(
    z.object({
      id: z.number().positive(),
      quantity: z.number().positive(),
      description: z.string(),
    }),
  ),
  optionalField: z.string().optional(),
});
export const createOrderResSchema = z.object({
  result: z.string(),
  message: z.string(),
});

export type CreateOrderReqBody = z.infer<typeof createOrderReqBodySchema>;
export type CreateOrderRes = z.infer<typeof createOrderResSchema>;
