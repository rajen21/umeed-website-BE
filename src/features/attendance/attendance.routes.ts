import { Router } from 'express';
import { AttendanceController } from './attendance.controller.js';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireAdmin } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { attendanceValidators } from '../../validators/attendance.validator.js';

const router = Router();

// Alias Handlers (frontend table names: /api/student_attendance, /api/volunteer_attendance)
router.get('/', requireAuth, AttendanceController.getAlias);
router.post('/', requireAuth, AttendanceController.postAlias);
router.post('/bulk', requireAuth, AttendanceController.markBulkAlias);

// Student Attendance
router.get('/students/:sessionId', requireAuth, AttendanceController.getStudentAttendance);
router.post(
  '/students',
  requireAuth,
  validate(attendanceValidators.markStudent),
  AttendanceController.markStudentAttendance,
);
router.post(
  '/students/bulk',
  requireAuth,
  validate(attendanceValidators.bulkMarkStudent),
  AttendanceController.markBulkStudentAttendance,
);

// Volunteer Attendance
router.get('/volunteers/:sessionId', requireAuth, AttendanceController.getVolunteerAttendance);
router.post(
  '/volunteers',
  requireAuth,
  validate(attendanceValidators.markVolunteer),
  AttendanceController.markVolunteerAttendance,
);
router.post(
  '/volunteers/bulk',
  requireAuth,
  validate(attendanceValidators.bulkMarkVolunteer),
  AttendanceController.markBulkVolunteerAttendance,
);

// Session Assignments
router.get(
  '/assignments/progress',
  requireAuth,
  requireAdmin,
  AttendanceController.getStudentAssignmentProgress,
);
router.get('/assignments/:sessionId', requireAuth, AttendanceController.getSessionAssignments);

router.get('/assignments', requireAuth, AttendanceController.getAssigmentByStudent);

router.post(
  '/assignments',
  requireAuth,
  validate(attendanceValidators.assignVolunteer),
  AttendanceController.createSessionAssignment,
);
router.post(
  '/assignments/bulk',
  requireAuth,
  validate(attendanceValidators.assignVolunteerBulk),
  AttendanceController.createBulkSessionAssignments,
);
router.patch(
  '/assignments/:id',
  requireAuth,
  validate(attendanceValidators.updateAssignment),
  AttendanceController.updateSessionAssignment,
);
router.delete('/assignments/:id', requireAuth, AttendanceController.deleteSessionAssignment);

export default router;
