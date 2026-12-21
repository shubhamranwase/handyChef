import mongoose from "mongoose";

const cookbookRecipeSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        title: { type: String, required: true, trim: true, maxlength: 160 },
        markdown: { type: String, required: true },
        ingredients: { type: [String], default: [] },
        madeIt: { type: Boolean, default: false },
        note: { type: String, default: "", maxlength: 1000 },
    },
    { timestamps: true }
);

const CookbookRecipe = mongoose.models.CookbookRecipe || mongoose.model("CookbookRecipe", cookbookRecipeSchema);

export default CookbookRecipe;