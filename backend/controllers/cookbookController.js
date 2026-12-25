import mongoose from "mongoose";
import CookbookRecipe from "../models/CookbookRecipe.js";

function serializeRecipe(doc) {
    return {
        id: String(doc._id),
        title: doc.title,
        markdown: doc.markdown,
        ingredients: doc.ingredients || [],
        madeIt: Boolean(doc.madeIt),
        note: doc.note || "",
        savedAt: doc.createdAt,
    }
}

// GET /api/cookbook
export async function getCookbook(req, res, next) {
    try {
        const recipes = await CookbookRecipe.find({ user: req.userId }).sort({ createdAt: -1 });
        return res.json({
            recipes: recipes.map(serializeRecipe)
        });
    } catch (error) {
        return next(error);
    }
}

// POST /api/cookbook
export async function saveCookbookRecipe(req, res, next) {
    try {
        const title = typeof req.body?.title === "string" ? req.body.title.trim().slice(0, 160) : "Saved Recipe";
        const markdown = typeof req.body?.markdown === "string" ? req.body.markdown.trim() : "";
        const ingredients = Array.isArray(req.body?.ingredients) ? req.body.ingredients
            .map((item) => (typeof item === "string" ? item.trim() : ""))
            .filter(Boolean).slice(0, 30) : [];

        if (!markdown) {
            return res.status(400).json({
                error: "Recipe markdown is required."
            });
        }

        const existing = await CookbookRecipe.findOne({ user: req.userId, markdown });
        if (existing) {
            return res.status(200).json({
                recipe: serializeRecipe(existing)
            });
        }

        const created = await CookbookRecipe.create({
            user: req.userId,
            title: title || "Saved Recipe",
            markdown,
            ingredients
        });

        return res.status(201).json({
            recipe: serializeRecipe(created)
        });

    } catch (error) {
        return next(error)
    }
}

// POST /api/cookbook/sync (import guest recipes from localStorage on login)

export async function syncCookbook(req, res, next) {
    try {
        const incoming = Array.isArray(req.body?.recipes) ? req.body.recipes.slice(0, 50) : [];

        for (const item of incoming) {
            const markdown = typeof item?.markdown === "string" ? item.markdown.trim() : "";

            if (!markdown) continue;

            const exists = await CookbookRecipe.exists({
                user: req.userId, markdown
            });
            if (exists) continue;
            await CookbookRecipe.create({
                user: req.userId,
                title: typeof item?.title === "string" ? item.title.trim().slice(0, 160) || "Saved Recipe" : "Saved Recipe",
                markdown,
                ingredients: Array.isArray(item?.ingredients)
                    ? item.ingredients
                        .map((i) => (typeof i === "string" ? i.trim() : ""))
                        .filter(Boolean)
                        .slice(0, 30)
                    : [],
                madeIt: Boolean(item?.madeIt),
                note:
                    typeof item?.note === "string" ? item.note.slice(0, 1000) : "",
            });
        }
        const all = await CookbookRecipe.find({ user: req.userId }).sort({
            createdAt: -1,
        });
        return res.json({ recipes: all.map(serializeRecipe) });

    } catch (error) {
        return next(error)
    }
}

// PATCH /api/cookbook/:id
export async function updateCookbookRecipe(req, res, next) {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ error: "Invalid recipe ID." });
        }

        const updates = {};
        if (typeof req.body?.madeIt === "boolean") {
            updates.madeIt = req.body.madeIt;
        }
        if (typeof req.body?.note === "string") {
            updates.note = req.body.note.slice(0, 1000);
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: "No valid fields to update." });
        }
        const updated = await CookbookRecipe.findOneAndUpdate(
            { _id: id, user: req.userId },
            { $set: updates },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ error: "Recipe not found." });
        }

        return res.json({ recipe: serializeRecipe(updated) });
    } catch (err) {
        return next(err);
    }
}

// DELETE /api/cookbook/:id
export async function deleteCookbookRecipe(req, res, next) {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ error: "Invalid recipe ID." });
        }

        const deleted = await CookbookRecipe.findOneAndDelete({
            _id: id,
            user: req.userId,
        });

        if (!deleted) {
            return res.status(404).json({ error: "Recipe not found." });
        }

        return res.json({ success: true, id: String(deleted._id) });
    } catch (err) {
        return next(err);
    }
}