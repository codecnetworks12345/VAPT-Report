import { env } from '../config/env.js';

/**
 * OpenAPI 3 document for the VAPT Management API, served at `/api/docs`.
 *
 * Kept DRY with small builders: `crudPaths()` emits the standard list/create/
 * update/delete path set (mirroring the `createCrudRouter` factory), and the
 * shared response/param helpers avoid repeating `security`, `Error`, etc.
 */

const bearer = [{ bearerAuth: [] }];

const errorSchemaRef = { $ref: '#/components/schemas/Error' };

function jsonBody(schema: object, required = true) {
  return { required, content: { 'application/json': { schema } } };
}

function jsonResponse(description: string, schema: object) {
  return { description, content: { 'application/json': { schema } } };
}

const responses = {
  badRequest: { description: 'Validation failed', content: { 'application/json': { schema: errorSchemaRef } } },
  unauthorized: { description: 'Missing or invalid token', content: { 'application/json': { schema: errorSchemaRef } } },
  notFound: { description: 'Resource not found', content: { 'application/json': { schema: errorSchemaRef } } },
};

const idParam = (name = 'id') => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string' },
});

/** Standard CRUD path set for a catalog resource (matches createCrudRouter). */
function crudPaths(opts: {
  base: string;
  tag: string;
  key: string; // single entity JSON key
  listKey: string; // list JSON key
  entity: string; // component schema name for the entity
  input: string; // component schema name for the create/update body
}) {
  const { base, tag, key, listKey, entity, input } = opts;
  const entityRef = { $ref: `#/components/schemas/${entity}` };
  const inputRef = { $ref: `#/components/schemas/${input}` };
  return {
    [base]: {
      get: {
        tags: [tag],
        summary: `List ${listKey}`,
        security: bearer,
        responses: {
          200: jsonResponse('OK', { type: 'object', properties: { [listKey]: { type: 'array', items: entityRef } } }),
          401: responses.unauthorized,
        },
      },
      post: {
        tags: [tag],
        summary: `Create a ${key}`,
        security: bearer,
        requestBody: jsonBody(inputRef),
        responses: {
          201: jsonResponse('Created', { type: 'object', properties: { [key]: entityRef } }),
          400: responses.badRequest,
          401: responses.unauthorized,
        },
      },
    },
    [`${base}/{id}`]: {
      put: {
        tags: [tag],
        summary: `Update a ${key}`,
        security: bearer,
        parameters: [idParam()],
        requestBody: jsonBody(inputRef),
        responses: {
          200: jsonResponse('OK', { type: 'object', properties: { [key]: entityRef } }),
          400: responses.badRequest,
          401: responses.unauthorized,
          404: responses.notFound,
        },
      },
      delete: {
        tags: [tag],
        summary: `Delete a ${key}`,
        security: bearer,
        parameters: [idParam()],
        responses: { 204: { description: 'Deleted' }, 401: responses.unauthorized, 404: responses.notFound },
      },
    },
  };
}

const str = { type: 'string' };
const strNullable = { type: 'string', nullable: true };

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'VAPT Management API',
    version: '1.0.0',
    description:
      'Backend for the VAPT Management Tool — auth, projects, reports (+ per-section endpoints) and the assessment catalogs. All endpoints except `/auth/*` require a Bearer access token.',
  },
  servers: [{ url: `http://localhost:${env.PORT}`, description: 'Local dev' }],
  tags: [
    { name: 'Auth', description: 'Login + slider-captcha challenge' },
    { name: 'Projects', description: 'Project records' },
    { name: 'Reports', description: 'Report root + per-section (methodology, scope, team, tools, scanning phases, findings) + .docx export' },
    { name: 'Report Types', description: 'Catalog: Type of Audit Report options' },
    { name: 'Assessment Types', description: 'Catalog: types of assessment (services)' },
    { name: 'Assessment Details', description: 'Objective/Approach per assessment type' },
    { name: 'Assessment Tools', description: 'Tools/software per assessment type' },
    { name: 'Team Members', description: 'Catalog: reusable auditing-team members' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: str,
              message: str,
              details: { type: 'object', nullable: true, additionalProperties: true },
            },
          },
        },
      },
      // ── Auth ──
      LoginRequest: {
        type: 'object',
        required: ['email', 'password', 'captchaToken'],
        properties: { email: { type: 'string', format: 'email' }, password: str, captchaToken: str },
      },
      // ── Projects ──
      Project: {
        type: 'object',
        properties: {
          id: str,
          code: str,
          name: str,
          type: str,
          status: str,
          targetEndDate: strNullable,
          createdAt: str,
          updatedAt: str,
        },
      },
      ProjectInput: {
        type: 'object',
        required: ['code', 'name', 'type', 'status'],
        properties: {
          code: str,
          name: str,
          type: { type: 'string', enum: ['VAPT', 'PT', 'Config Review', 'Compliance Audit', 'Red Team Engagement', 'Source Code Audit'] },
          status: str,
          targetEndDate: { type: 'string', description: 'YYYY-MM-DD, or empty to clear' },
        },
      },
      // ── Reports ──
      Report: { type: 'object', additionalProperties: true, description: 'Report root record + included sections' },
      ReportCoverInput: {
        type: 'object',
        required: ['documentId', 'reportType', 'clientName', 'auditTypes'],
        properties: {
          projectId: str,
          documentId: { type: 'string', description: 'CNPL-DDMMYYYY or CNPL-DDMMYYYY-NNN' },
          reportType: str,
          clientName: str,
          auditTypes: { type: 'array', items: str },
        },
        additionalProperties: true,
      },
      // ── Catalogs ──
      ReportType: {
        type: 'object',
        properties: { id: str, name: str, sortOrder: { type: 'integer' }, createdAt: str, updatedAt: str },
      },
      ReportTypeInput: { type: 'object', required: ['name'], properties: { name: str } },
      TeamMember: {
        type: 'object',
        properties: {
          id: str,
          name: str,
          designation: strNullable,
          email: strNullable,
          quals: strNullable,
          certInListed: strNullable,
          sortOrder: { type: 'integer' },
        },
      },
      TeamMemberInput: {
        type: 'object',
        required: ['name'],
        properties: { name: str, designation: str, email: str, quals: str, certInListed: str },
      },
      AssessmentType: {
        type: 'object',
        properties: { id: str, name: str, createdAt: str, updatedAt: str },
      },
      AssessmentTypeInput: {
        type: 'object',
        required: ['name'],
        properties: { name: str, description: str },
      },
      AssessmentDetail: { type: 'object', additionalProperties: true },
      AssessmentDetailInput: {
        type: 'object',
        required: ['assessmentTypeId'],
        properties: { assessmentTypeId: str, summary: str, objective: str, approach: str },
      },
    },
  },
  paths: {
    // ── Auth ──
    '/api/auth/captcha/challenge': {
      get: { tags: ['Auth'], summary: 'Start a slider-captcha challenge', responses: { 200: { description: 'Challenge issued' } } },
    },
    '/api/auth/captcha/verify': {
      post: { tags: ['Auth'], summary: 'Verify a captcha solution', requestBody: jsonBody({ type: 'object' }), responses: { 200: { description: 'Captcha token issued' }, 400: responses.badRequest } },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in with credentials + captcha token',
        requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }),
        responses: { 200: { description: 'Access token + user' }, 400: responses.badRequest, 401: responses.unauthorized },
      },
    },

    // ── Projects ──
    '/api/projects': {
      get: { tags: ['Projects'], summary: 'List projects', security: bearer, responses: { 200: jsonResponse('OK', { type: 'object', properties: { projects: { type: 'array', items: { $ref: '#/components/schemas/Project' } } } }), 401: responses.unauthorized } },
      post: { tags: ['Projects'], summary: 'Create a project', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/ProjectInput' }), responses: { 201: jsonResponse('Created', { type: 'object', properties: { project: { $ref: '#/components/schemas/Project' } } }), 400: responses.badRequest, 401: responses.unauthorized } },
    },
    '/api/projects/{id}': {
      put: { tags: ['Projects'], summary: 'Update a project', security: bearer, parameters: [idParam()], requestBody: jsonBody({ $ref: '#/components/schemas/ProjectInput' }), responses: { 200: jsonResponse('OK', { type: 'object', properties: { project: { $ref: '#/components/schemas/Project' } } }), 400: responses.badRequest, 401: responses.unauthorized, 404: responses.notFound } },
    },

    // ── Reports (root + sections + export) ──
    '/api/reports': {
      get: { tags: ['Reports'], summary: 'List reports', security: bearer, responses: { 200: { description: 'OK' }, 401: responses.unauthorized } },
      post: { tags: ['Reports'], summary: 'Create/upsert a report (cover)', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/ReportCoverInput' }), responses: { 201: jsonResponse('Created', { type: 'object', properties: { report: { $ref: '#/components/schemas/Report' } } }), 400: responses.badRequest, 401: responses.unauthorized } },
    },
    '/api/reports/by-project/{projectId}': {
      get: { tags: ['Reports'], summary: 'Get a project’s saved report of a type', security: bearer, parameters: [idParam('projectId'), { name: 'type', in: 'query', schema: str }], responses: { 200: { description: 'Report or null' }, 401: responses.unauthorized } },
    },
    '/api/reports/{id}': {
      get: { tags: ['Reports'], summary: 'Get a report with all sections', security: bearer, parameters: [idParam()], responses: { 200: { description: 'OK' }, 401: responses.unauthorized, 404: responses.notFound } },
      put: { tags: ['Reports'], summary: 'Update the cover', security: bearer, parameters: [idParam()], requestBody: jsonBody({ $ref: '#/components/schemas/ReportCoverInput' }), responses: { 200: { description: 'OK' }, 400: responses.badRequest, 401: responses.unauthorized, 404: responses.notFound } },
      delete: { tags: ['Reports'], summary: 'Delete a report', security: bearer, parameters: [idParam()], responses: { 204: { description: 'Deleted' }, 401: responses.unauthorized, 404: responses.notFound } },
    },
    '/api/reports/{id}/export/docx': {
      get: { tags: ['Reports'], summary: 'Generate the Word (.docx) report', security: bearer, parameters: [idParam()], responses: { 200: { description: '.docx binary', content: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { schema: { type: 'string', format: 'binary' } } } }, 401: responses.unauthorized, 404: responses.notFound } },
    },
    ...reportSectionPaths('methodology'),
    ...reportSectionPaths('scanning-phases'),
    ...reportSectionPaths('team'),
    ...reportSectionPaths('scope'),
    ...reportSectionPaths('tools'),
    ...reportSectionPaths('findings'),

    // ── Catalogs (CRUD) ──
    ...crudPaths({ base: '/api/report-types', tag: 'Report Types', key: 'reportType', listKey: 'reportTypes', entity: 'ReportType', input: 'ReportTypeInput' }),
    ...crudPaths({ base: '/api/team-members', tag: 'Team Members', key: 'teamMember', listKey: 'teamMembers', entity: 'TeamMember', input: 'TeamMemberInput' }),

    // ── Assessment catalogs (bespoke shapes) ──
    '/api/assessment-types': {
      get: { tags: ['Assessment Types'], summary: 'List assessment types', security: bearer, responses: { 200: jsonResponse('OK', { type: 'object', properties: { assessmentTypes: { type: 'array', items: { $ref: '#/components/schemas/AssessmentType' } } } }), 401: responses.unauthorized } },
      post: { tags: ['Assessment Types'], summary: 'Create an assessment type', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/AssessmentTypeInput' }), responses: { 201: { description: 'Created' }, 400: responses.badRequest, 401: responses.unauthorized } },
    },
    '/api/assessment-types/{id}': {
      delete: { tags: ['Assessment Types'], summary: 'Delete an assessment type', security: bearer, parameters: [idParam()], responses: { 204: { description: 'Deleted' }, 401: responses.unauthorized, 404: responses.notFound } },
    },
    '/api/assessment-details': {
      get: { tags: ['Assessment Details'], summary: 'List assessment details', security: bearer, responses: { 200: { description: 'OK' }, 401: responses.unauthorized } },
      post: { tags: ['Assessment Details'], summary: 'Upsert Objective/Approach for a type', security: bearer, requestBody: jsonBody({ $ref: '#/components/schemas/AssessmentDetailInput' }), responses: { 201: { description: 'Saved' }, 400: responses.badRequest, 401: responses.unauthorized } },
    },
    '/api/assessment-details/{id}': {
      delete: { tags: ['Assessment Details'], summary: 'Delete assessment details', security: bearer, parameters: [idParam()], responses: { 204: { description: 'Deleted' }, 401: responses.unauthorized, 404: responses.notFound } },
    },
    '/api/assessment-tools': {
      get: { tags: ['Assessment Tools'], summary: 'List all assessment tools', security: bearer, responses: { 200: { description: 'OK' }, 401: responses.unauthorized } },
      put: { tags: ['Assessment Tools'], summary: 'Bulk-replace tools for a type', security: bearer, requestBody: jsonBody({ type: 'object' }), responses: { 200: { description: 'Saved' }, 400: responses.badRequest, 401: responses.unauthorized } },
    },
  },
};

/** Per-section report endpoints: GET + PUT /api/reports/{id}/<section>. */
function reportSectionPaths(section: string) {
  return {
    [`/api/reports/{id}/${section}`]: {
      get: { tags: ['Reports'], summary: `Get the ${section} section`, security: bearer, parameters: [idParam()], responses: { 200: { description: 'OK' }, 401: responses.unauthorized, 404: responses.notFound } },
      put: { tags: ['Reports'], summary: `Replace the ${section} section`, security: bearer, parameters: [idParam()], requestBody: jsonBody({ type: 'object' }), responses: { 200: { description: 'Saved' }, 400: responses.badRequest, 401: responses.unauthorized, 404: responses.notFound } },
    },
  };
}
