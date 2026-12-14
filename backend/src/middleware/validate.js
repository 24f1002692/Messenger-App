import { z } from "zod";

export const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        const { fieldErrors, formErrors } = z.flattenError(result.error);
        return res.status(400).json({ error: 'Validation failed', fieldErrors, formErrors });
    }
    req.body = result.data;
    next();
};