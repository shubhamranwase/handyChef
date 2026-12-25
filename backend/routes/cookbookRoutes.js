import { Router } from 'express';
import { deleteCookbookRecipe, getCookbook, saveCookbookRecipe, syncCookbook, updateCookbookRecipe } from "../controllers/cookbookController.js";
import { authMiddleware } from "../middleware/authMiddleware.js"

const router = Router();

// Every cookbook route requires a valid Bearer access token
router.use(authMiddleware);

router.get("/", getCookbook);
router.post("/", saveCookbookRecipe);
router.post("/sync", syncCookbook);
router.patch("/:id", updateCookbookRecipe);
router.delete("/:id", deleteCookbookRecipe);

export default router;