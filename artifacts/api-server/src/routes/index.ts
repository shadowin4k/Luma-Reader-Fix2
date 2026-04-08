import { Router, type IRouter } from "express";
import healthRouter from "./health";
import readerRouter from "./reader";

const router: IRouter = Router();

router.use(healthRouter);
router.use(readerRouter);

export default router;
