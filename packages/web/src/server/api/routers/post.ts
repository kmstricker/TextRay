/**
 * @file post.ts
 * @description Simple example tRPC router for TextRay. This is kept as a basic
 * example router that doesn't interact with the database.
 */

import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const postRouter = createTRPCRouter({
  /**
   * Simple hello procedure for testing tRPC connectivity.
   */
  hello: publicProcedure
    .input(z.object({ text: z.string() }))
    .query(({ input }) => {
      return {
        greeting: `Hello ${input.text}`,
      };
    }),

  /**
   * Health check procedure for API status.
   */
  healthCheck: publicProcedure.query(() => {
    return {
      status: "healthy",
      timestamp: new Date().toISOString(),
      service: "TextRay API",
    };
  }),
});
