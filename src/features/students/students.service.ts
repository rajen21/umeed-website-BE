import prismaInstance from '../../db/index.js';
const prisma = prismaInstance!;
import { generateStudentId } from '../../utils/idGenerator.js';
import {
    parseStudentLocationsJson,
    resolveStudentLocationCode,
    STUDENT_LOCATIONS_SETTING_KEY,
} from '../../constants/student-locations.js';

export class StudentsService {
    static async getStudentLocations() {
        const setting = await prisma.app_settings.findUnique({
            where: { key: STUDENT_LOCATIONS_SETTING_KEY },
        });
        return parseStudentLocationsJson(setting?.value ?? null);
    }

    static async getAllStudents(filters: { status?: string; classGrade?: string }) {
        const where: any = {};
        if (filters.status) where.status = String(filters.status);
        if (filters.classGrade) where.class_grade = String(filters.classGrade);

        return await prisma.students.findMany({
            where,
            orderBy: { created_at: 'desc' }
        });
    }

    static async getStudentById(id: string) {
        return await prisma.students.findUnique({ where: { id } });
    }

    static async createStudent(dataParams: any) {
        const {
            name, fullName, gender, dateOfBirth, schoolName, classGrade,
            parentName, parentGuardianName, parentContact, parentContactNumber,
            address, area, areaLocality, status = 'active', notes, imageUrl,
            rollNumber, locationCode, full_name, date_of_birth, school_name,
            class_grade, parent_name, parent_guardian_name, parent_contact,
            parent_contact_number, area_locality, image_url, roll_number, location_code,
            location, documents
        } = dataParams;

        const finalName = (fullName || full_name || name)?.trim();
        if (!finalName) throw new Error('Name is required');

        if (!gender || !String(gender).trim()) throw new Error('Gender is required');

        const locationInput = (locationCode || location_code || location)?.trim();
        if (!locationInput) throw new Error('Location is required');

        const locationOptions = await StudentsService.getStudentLocations();
        const resolvedLocationCode = resolveStudentLocationCode(locationInput, locationOptions);
        if (!resolvedLocationCode) {
            throw new Error(
                `Invalid location. Choose one of: ${locationOptions.map((l) => l.label).join(', ')}`
            );
        }

        const studentId = await generateStudentId();
        const documentsJson =
            documents === undefined || documents === null || documents === ''
                ? null
                : typeof documents === 'string'
                  ? documents
                  : JSON.stringify(documents);

        return await prisma.students.create({
            data: {
                id: studentId,
                name: finalName,
                full_name: finalName,
                gender: String(gender).trim().toLowerCase(),
                date_of_birth: dateOfBirth || date_of_birth || null,
                school_name: schoolName || school_name || null,
                class_grade: classGrade || class_grade || null,
                parent_name: parentName || parent_name || null,
                parent_guardian_name: parentGuardianName || parent_guardian_name || null,
                parent_contact: parentContact || parent_contact || null,
                parent_contact_number: parentContactNumber || parent_contact_number || null,
                address: address || null,
                area: area || null,
                area_locality: areaLocality || area_locality || null,
                status,
                notes: notes || null,
                image_url: imageUrl || image_url || null,
                roll_number: rollNumber || roll_number || null,
                location_code: resolvedLocationCode,
                documents: documentsJson,
                enrollment_date: new Date().toISOString()
            }
        });
    }

    static async updateStudent(id: string, dataParams: any) {
        const existing = await prisma.students.findUnique({ where: { id } });
        if (!existing) throw new Error('Student not found');

        const fields: Record<string, string> = {
            name: 'name', fullName: 'full_name', full_name: 'full_name', gender: 'gender', dateOfBirth: 'date_of_birth',
            date_of_birth: 'date_of_birth', schoolName: 'school_name', school_name: 'school_name',
            classGrade: 'class_grade', class_grade: 'class_grade', parentName: 'parent_name',
            parent_name: 'parent_name', parentGuardianName: 'parent_guardian_name',
            parent_guardian_name: 'parent_guardian_name', parentContact: 'parent_contact',
            parent_contact: 'parent_contact', parentContactNumber: 'parent_contact_number',
            parent_contact_number: 'parent_contact_number', address: 'address', area: 'area',
            areaLocality: 'area_locality', area_locality: 'area_locality', status: 'status',
            notes: 'notes', imageUrl: 'image_url', image_url: 'image_url',
            rollNumber: 'roll_number', roll_number: 'roll_number',
        };

        const data: any = {};
        for (const [jsField, dbField] of Object.entries(fields)) {
            if (!Object.hasOwn(dataParams, jsField)) continue;
            const raw = dataParams[jsField];
            if (dbField === 'gender') {
                data.gender =
                    raw === null || raw === '' ? null : String(raw).trim().toLowerCase();
                continue;
            }
            if (dbField === 'status' && (raw === null || raw === '')) continue;
            data[dbField] = raw === null || raw === '' ? null : raw;
        }

        if (data.full_name !== undefined) data.name = data.full_name;
        if (data.name !== undefined && data.full_name === undefined) data.full_name = data.name;

        const locationInput =
            dataParams.location_code ?? dataParams.locationCode ?? dataParams.location;
        if (locationInput !== undefined && locationInput !== null && String(locationInput).trim()) {
            const locationOptions = await StudentsService.getStudentLocations();
            const resolved = resolveStudentLocationCode(String(locationInput), locationOptions);
            if (!resolved) {
                throw new Error(
                    `Invalid location. Choose one of: ${locationOptions.map((l) => l.label).join(', ')}`
                );
            }
            data.location_code = resolved;
        }

        if (Object.hasOwn(dataParams, 'documents')) {
            data.documents =
                dataParams.documents === null || dataParams.documents === ''
                    ? null
                    : typeof dataParams.documents === 'string'
                      ? dataParams.documents
                      : JSON.stringify(dataParams.documents);
        }

        if (Object.keys(data).length > 0) {
            data.updated_at = new Date().toISOString();
        }

        return await prisma.students.update({
            where: { id },
            data
        });
    }

    static async deleteStudent(id: string) {
        const existing = await prisma.students.findUnique({ where: { id } });
        if (!existing) throw new Error('Student not found');

        await prisma.students.delete({ where: { id } });
        return true;
    }
}
