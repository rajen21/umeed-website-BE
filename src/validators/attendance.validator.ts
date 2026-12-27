import Joi from 'joi';

const attendanceStatus = Joi.string().valid('present', 'absent', 'late', 'excused');

const optionalRemark = Joi.string().trim().allow('', null).optional();

const studentRecord = Joi.object({
  studentId: Joi.string().optional(),
  student_id: Joi.string().optional(),
  status: attendanceStatus.required(),
  remark: optionalRemark,
}).custom((record, helpers) => {
  const studentId = record.studentId || record.student_id;
  if (!studentId) {
    return helpers.error('any.custom', {
      message: 'studentId is required on each record',
    });
  }
  return { studentId, status: record.status, remark: record.remark };
});

const volunteerRecord = Joi.object({
  volunteerId: Joi.string().optional(),
  volunteer_id: Joi.string().optional(),
  status: attendanceStatus.required(),
  remark: optionalRemark,
}).custom((record, helpers) => {
  const volunteerId = record.volunteerId || record.volunteer_id;
  if (!volunteerId) {
    return helpers.error('any.custom', {
      message: 'volunteerId is required on each record',
    });
  }
  return { volunteerId, status: record.status, remark: record.remark };
});

function normalizeSessionId(body: Record<string, unknown>) {
  return (body.sessionId || body.session_id) as string | undefined;
}

function normalizeRecords(body: Record<string, unknown>) {
  return (body.attendanceRecords || body.attendance_records || body.records) as
    unknown[] | undefined;
}

export const attendanceValidators = {
  markStudent: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    studentId: Joi.string().optional(),
    student_id: Joi.string().optional(),
    status: attendanceStatus.required(),
    remark: optionalRemark,
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const studentId = body.studentId || body.student_id;
    if (!sessionId || !studentId) {
      return helpers.error('any.custom', {
        message: 'sessionId and studentId are required',
      });
    }
    return { sessionId, studentId, status: body.status, remark: body.remark };
  }),

  bulkMarkStudent: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    attendanceRecords: Joi.array().items(studentRecord).optional(),
    attendance_records: Joi.array().items(studentRecord).optional(),
    records: Joi.array().items(studentRecord).optional(),
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const rawRecords = normalizeRecords(body);
    if (!sessionId) {
      return helpers.error('any.custom', { message: 'sessionId is required' });
    }
    if (!Array.isArray(rawRecords)) {
      return helpers.error('any.custom', {
        message: 'attendanceRecords is required',
      });
    }
    const attendanceRecords: {
      studentId: string;
      status: string;
      remark?: string | null;
    }[] = [];
    for (const record of rawRecords) {
      const parsed = studentRecord.validate(record);
      if (parsed.error) {
        return helpers.error('any.custom', { message: parsed.error.message });
      }
      attendanceRecords.push(
        parsed.value as {
          studentId: string;
          status: string;
          remark?: string | null;
        },
      );
    }
    return { sessionId, attendanceRecords };
  }),

  bulkMarkVolunteer: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    attendanceRecords: Joi.array().items(volunteerRecord).optional(),
    attendance_records: Joi.array().items(volunteerRecord).optional(),
    records: Joi.array().items(volunteerRecord).optional(),
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const rawRecords = normalizeRecords(body);
    if (!sessionId) {
      return helpers.error('any.custom', { message: 'sessionId is required' });
    }
    if (!Array.isArray(rawRecords)) {
      return helpers.error('any.custom', {
        message: 'attendanceRecords is required',
      });
    }
    const attendanceRecords: {
      volunteerId: string;
      status: string;
      remark?: string | null;
    }[] = [];
    for (const record of rawRecords) {
      const parsed = volunteerRecord.validate(record);
      if (parsed.error) {
        return helpers.error('any.custom', { message: parsed.error.message });
      }
      attendanceRecords.push(
        parsed.value as {
          volunteerId: string;
          status: string;
          remark?: string | null;
        },
      );
    }
    return { sessionId, attendanceRecords };
  }),

  markVolunteer: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    volunteerId: Joi.string().optional(),
    volunteer_id: Joi.string().optional(),
    status: attendanceStatus.required(),
    remark: optionalRemark,
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const volunteerId = body.volunteerId || body.volunteer_id;
    if (!sessionId || !volunteerId) {
      return helpers.error('any.custom', {
        message: 'sessionId and volunteerId are required',
      });
    }
    return { sessionId, volunteerId, status: body.status, remark: body.remark };
  }),

  assignVolunteer: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    volunteerId: Joi.string().optional(),
    volunteer_id: Joi.string().optional(),
    studentId: Joi.string().optional(),
    student_id: Joi.string().optional(),
    sessionDate: Joi.alternatives().try(Joi.date(), Joi.string()).optional(),
    session_date: Joi.alternatives().try(Joi.date(), Joi.string()).optional(),
    subject: Joi.string().trim().max(100).allow('', null).optional(),
    topic: Joi.string().trim().max(255).allow('', null).optional(),
    notes: Joi.string().trim().allow('', null).optional(),
    status: Joi.string().trim().max(20).allow('', null).optional(),
    rating: Joi.number().integer().min(1).max(5).allow(null).optional(),
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const volunteerId = body.volunteerId || body.volunteer_id;
    const studentId = body.studentId || body.student_id;
    if (!sessionId || !volunteerId || !studentId) {
      return helpers.error('any.custom', {
        message: 'sessionId, volunteerId, and studentId are required',
      });
    }
    return {
      sessionId,
      volunteerId,
      studentId,
      sessionDate: body.sessionDate ?? body.session_date,
      subject: body.subject,
      topic: body.topic,
      notes: body.notes,
      status: body.status,
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
    };
  }),

  assignVolunteerBulk: Joi.object({
    sessionId: Joi.string().optional(),
    session_id: Joi.string().optional(),
    volunteerId: Joi.string().optional(),
    volunteer_id: Joi.string().optional(),
    studentIds: Joi.array().items(Joi.string().trim().min(1)).min(1).optional(),
    student_ids: Joi.array().items(Joi.string().trim().min(1)).min(1).optional(),
    sessionDate: Joi.alternatives().try(Joi.date(), Joi.string()).optional(),
    session_date: Joi.alternatives().try(Joi.date(), Joi.string()).optional(),
    subject: Joi.string().trim().max(100).allow('', null).optional(),
    topic: Joi.string().trim().max(255).allow('', null).optional(),
    notes: Joi.string().trim().allow('', null).optional(),
    status: Joi.string().trim().max(20).allow('', null).optional(),
    rating: Joi.number().integer().min(1).max(5).allow(null).optional(),
  }).custom((body, helpers) => {
    const sessionId = normalizeSessionId(body);
    const volunteerId = body.volunteerId || body.volunteer_id;
    const rawStudentIds = (body.studentIds || body.student_ids) as string[] | undefined;
    if (!sessionId || !volunteerId || !Array.isArray(rawStudentIds) || rawStudentIds.length === 0) {
      return helpers.error('any.custom', {
        message: 'sessionId, volunteerId, and studentIds are required',
      });
    }
    return {
      sessionId,
      volunteerId,
      studentIds: Array.from(new Set(rawStudentIds)),
      sessionDate: body.sessionDate ?? body.session_date,
      subject: body.subject,
      topic: body.topic,
      notes: body.notes,
      status: body.status,
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
    };
  }),

  updateAssignment: Joi.object({
    volunteerId: Joi.string().optional(),
    volunteer_id: Joi.string().optional(),
    subject: Joi.string().trim().max(100).allow('', null).optional(),
    topic: Joi.string().trim().max(255).allow('', null).optional(),
    notes: Joi.string().trim().allow('', null).optional(),
    status: Joi.string().trim().max(20).allow('', null).optional(),
    rating: Joi.number().integer().min(1).max(5).allow(null).optional(),
  }).custom((body) => {
    const volunteerId = body.volunteerId || body.volunteer_id;
    return {
      ...(volunteerId ? { volunteerId } : {}),
      ...(body.subject !== undefined ? { subject: body.subject } : {}),
      ...(body.topic !== undefined ? { topic: body.topic } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
    };
  }),
};
