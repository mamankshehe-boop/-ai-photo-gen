import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { createImage, getImagesByUserId, deleteImage } from "./db";
import { generateImage } from "./_core/imageGeneration";
import { storagePut } from "./storage";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  image: router({
    generate: protectedProcedure
      .input(z.object({ prompt: z.string().min(1).max(500) }))
      .mutation(async ({ input, ctx }) => {
        try {
          const imageRecord = await createImage({
            userId: ctx.user.id,
            prompt: input.prompt,
            imageUrl: "",
            imageKey: "",
            status: "pending",
          });

          const imageId = (imageRecord as any).insertId || 0;

          try {
            const result = await generateImage({
              prompt: input.prompt,
            });
            const imageUrl = result.url;
            if (!imageUrl) throw new Error("Failed to generate image URL");

            const imageBuffer = await fetch(imageUrl).then((res) => res.arrayBuffer());
            const fileKey = `images/${ctx.user.id}/${imageId}-${Date.now()}.png`;
            const { url } = await storagePut(fileKey, Buffer.from(imageBuffer), "image/png");

            await createImage({
              userId: ctx.user.id,
              prompt: input.prompt,
              imageUrl: url,
              imageKey: fileKey,
              status: "completed",
            });

            return { success: true, imageUrl: url };
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : "Unknown error";
            await createImage({
              userId: ctx.user.id,
              prompt: input.prompt,
              imageUrl: "",
              imageKey: "",
              status: "failed",
              errorMessage: errorMsg,
            });
            throw error;
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : "Failed to generate image";
          throw new Error(message);
        }
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return getImagesByUserId(ctx.user.id);
    }),

    delete: protectedProcedure
      .input(z.object({ imageId: z.number() }))
      .mutation(async ({ input }) => {
        await deleteImage(input.imageId);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
