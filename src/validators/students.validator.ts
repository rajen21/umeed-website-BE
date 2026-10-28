import Joi from 'joi';

const optionalString = Joi.string().trim().allow('', null).optional();

const optionalDocuments = Joi.alternatives()
    .try(Joi.string(), Joi.object(), Joi.array())
    .allow(null, '')
    .optional();

export const studentValidators = {
    create: Joi.object({
        name: optionalString,
        fullName: optionalString,
        full_name: optionalString,
        gender: Joi.string().trim().required(),
        dateOfBirth: optionalString,
        date_of_birth: optionalString,
        schoolName: optionalString,
        school_name: optionalString,
        classGrade: optionalString,
        class_grade: optionalString,
        parentName: optionalString,
        parent_name: optionalString,
        parentGuardianName: optionalString,
        parent_guardian_name: optionalString,
        parentContact: optionalString,
        parent_contact: optionalString,
        parentContactNumber: optionalString,
        parent_contact_number: optionalString,
        address: optionalString,
        area: optionalString,
        areaLocality: optionalString,
        area_locality: optionalString,
        status: Joi.string().valid('active', 'inactive').optional(),
        notes: optionalString,
        imageUrl: optionalString,
        image_url: optionalString,
        rollNumber: optionalString,
        roll_number: optionalString,
        location: Joi.string().trim().optional(),
        locationCode: Joi.string().trim().optional(),
        location_code: Joi.string().trim().optional(),
        documents: optionalDocuments,
    }).custom((body, helpers) => {
        const name = body.full_name || body.fullName || body.name;
        if (!name || !String(name).trim()) {
            return helpers.error('any.custom', { message: 'Name is required' });
        }
        const location = body.location_code || body.locationCode || body.location;
        if (!location || !String(location).trim()) {
            return helpers.error('any.custom', { message: 'Location is required' });
        }
        return body;
    }),

    update: Joi.object({
        name: optionalString,
        fullName: optionalString,
        full_name: optionalString,
        gender: Joi.string().trim().allow(null, '').optional(),
        dateOfBirth: optionalString,
        date_of_birth: optionalString,
        schoolName: optionalString,
        school_name: optionalString,
        classGrade: optionalString,
        class_grade: optionalString,
        parentName: optionalString,
        parent_name: optionalString,
        parentGuardianName: optionalString,
        parent_guardian_name: optionalString,
        parentContact: optionalString,
        parent_contact: optionalString,
        parentContactNumber: optionalString,
        parent_contact_number: optionalString,
        address: optionalString,
        area: optionalString,
        areaLocality: optionalString,
        area_locality: optionalString,
        status: Joi.string().valid('active', 'inactive').optional(),
        notes: optionalString,
        imageUrl: optionalString,
        image_url: optionalString,
        rollNumber: optionalString,
        roll_number: optionalString,
        location: optionalString,
        locationCode: optionalString,
        location_code: optionalString,
        documents: optionalDocuments,
    })
};
