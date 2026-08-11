import type { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

/** Validate `req.body` against a Zod schema; respond 422 on failure. */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(422).json({
        error: "Invalid request.",
        details: result.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}

/** Validate URL params against a Zod schema. */
export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      res.status(422).json({ error: "Invalid parameters." });
      return;
    }
    req.params = result.data as unknown as Request["params"];
    next();
  };
}
