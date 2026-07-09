import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { projectRouter } from './project.routes.js';
import { reportRouter } from './report.routes.js';
import { assessmentTypeRouter } from './assessment-type.routes.js';
import { assessmentDetailRouter } from './assessment-detail.routes.js';
import { assessmentToolRouter } from './assessment-tool.routes.js';
import { teamMemberRouter } from './team-member.routes.js';
import { reportTypeRouter } from './report-type.routes.js';

export const apiRouter: Router = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/projects', projectRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/assessment-types', assessmentTypeRouter);
apiRouter.use('/assessment-details', assessmentDetailRouter);
apiRouter.use('/assessment-tools', assessmentToolRouter);
apiRouter.use('/team-members', teamMemberRouter);
apiRouter.use('/report-types', reportTypeRouter);
