import { Router } from "express";
import {
  createRecipe,
  getDishSuggestions,
  getIngredientSwap,
  getPairingIdeas,
  streamRecipe,
} from "../controllers/recipeController.js";

const router = Router();

router.post("/", createRecipe);
router.post("/dishes", getDishSuggestions);
router.post("/stream", streamRecipe);
router.post("/swap", getIngredientSwap);
router.post("/pairings", getPairingIdeas);

export default router;
