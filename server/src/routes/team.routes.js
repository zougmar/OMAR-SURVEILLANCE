import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { create, getOne, list, update } from '../controllers/team.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { createTeamRequest, idRequest, listRequest, updateTeamRequest } from '../validators/index.js';

export const teamRouter = Router();
teamRouter.use(authenticate, attachScope);
teamRouter.get('/', authorize(PERMISSIONS.VIEW_TEAMS, PERMISSIONS.MANAGE_TEAMS), validate(listRequest), list);
teamRouter.post('/', authorize(PERMISSIONS.MANAGE_TEAMS), validate(createTeamRequest), create);
teamRouter.get('/:id', authorize(PERMISSIONS.VIEW_TEAMS, PERMISSIONS.MANAGE_TEAMS), validate(idRequest), getOne);
teamRouter.patch('/:id', authorize(PERMISSIONS.MANAGE_TEAMS), validate(updateTeamRequest), update);
