const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
    console.log('🌱 Seeding database...');

    // Create sample resources
    const resources = [
        { name: 'Lecture Hall A', type: 'ROOM', capacity: 120, location: 'Main Building, Floor 1', description: 'Large lecture hall with projector and sound system', photoUrl: 'https://picsum.photos/seed/room1/600/400', requiresApproval: false },
        { name: 'Lecture Hall B', type: 'ROOM', capacity: 80, location: 'Main Building, Floor 2', description: 'Medium lecture hall with whiteboard and projector', photoUrl: 'https://picsum.photos/seed/room2/600/400', requiresApproval: false },
        { name: 'Computer Lab 1', type: 'LAB', capacity: 40, location: 'IT Block, Floor 1', description: '40 workstations with i7 processors, dual monitors', photoUrl: 'https://picsum.photos/seed/lab1/600/400', requiresApproval: true },
        { name: 'Computer Lab 2', type: 'LAB', capacity: 30, location: 'IT Block, Floor 2', description: 'Advanced computing lab with GPU workstations', photoUrl: 'https://picsum.photos/seed/lab2/600/400', requiresApproval: true },
        { name: 'Physics Lab', type: 'LAB', capacity: 25, location: 'Science Block, Floor 1', description: 'Fully equipped physics experiment lab', photoUrl: 'https://picsum.photos/seed/lab3/600/400', requiresApproval: true },
        { name: 'Basketball Court', type: 'COURT', capacity: 20, location: 'Sports Complex', description: 'Indoor basketball court with seating', photoUrl: 'https://picsum.photos/seed/court1/600/400', requiresApproval: false },
        { name: 'Tennis Court', type: 'COURT', capacity: 4, location: 'Sports Complex', description: 'Outdoor tennis court with flood lights', photoUrl: 'https://picsum.photos/seed/court2/600/400', requiresApproval: false },
        { name: 'Seminar Room 101', type: 'ROOM', capacity: 30, location: 'Admin Block, Floor 1', description: 'Conference-style room with video conferencing', photoUrl: 'https://picsum.photos/seed/seminar1/600/400', requiresApproval: false },
        { name: 'Auditorium', type: 'ROOM', capacity: 500, location: 'Central Campus', description: 'Main auditorium with stage, sound system, and lighting', photoUrl: 'https://picsum.photos/seed/audi/600/400', requiresApproval: true },
        { name: 'Projector Kit A', type: 'EQUIPMENT', capacity: 1, location: 'IT Help Desk', description: 'Portable projector with HDMI cable and screen', photoUrl: 'https://picsum.photos/seed/equip1/600/400', requiresApproval: false },
    ];

    for (const resource of resources) {
        await prisma.resource.upsert({
            where: { id: resources.indexOf(resource) + 1 },
            update: resource,
            create: resource,
        });
    }

    console.log(`✅ Seeded ${resources.length} resources`);

    // Create admin user (password: admin123)
    const bcrypt = require('bcryptjs');
    const adminPassword = await bcrypt.hash('admin123', 10);

    await prisma.user.upsert({
        where: { email: 'admin@unibook.edu' },
        update: {},
        create: {
            email: 'admin@unibook.edu',
            password: adminPassword,
            name: 'Admin',
            role: 'admin',
            department: 'Administration',
        },
    });

    // Create sample student
    const studentPassword = await bcrypt.hash('student123', 10);
    await prisma.user.upsert({
        where: { email: 'student@unibook.edu' },
        update: {},
        create: {
            email: 'student@unibook.edu',
            password: studentPassword,
            name: 'John Student',
            role: 'student',
            department: 'Computer Science',
        },
    });

    // Create sample faculty
    const facultyPassword = await bcrypt.hash('faculty123', 10);
    await prisma.user.upsert({
        where: { email: 'faculty@unibook.edu' },
        update: {},
        create: {
            email: 'faculty@unibook.edu',
            password: facultyPassword,
            name: 'Prof. Smith',
            role: 'faculty',
            department: 'Computer Science',
        },
    });

    console.log('✅ Seeded sample users (admin@unibook.edu / admin123)');
    console.log('✅ Seeded sample users (student@unibook.edu / student123)');
    console.log('✅ Seeded sample users (faculty@unibook.edu / faculty123)');

    // Create sample resource dependencies
    // Projector Kit A (id=10) requires Seminar Room 101 (id=8) - must book room to use projector
    await prisma.resourceDependency.upsert({
        where: { resourceId_dependsOnId: { resourceId: 10, dependsOnId: 8 } },
        update: {},
        create: { resourceId: 10, dependsOnId: 8, isRequired: true },
    });

    // Computer Lab 2 (id=4) optionally suggests Computer Lab 1 (id=3) - overflow option
    await prisma.resourceDependency.upsert({
        where: { resourceId_dependsOnId: { resourceId: 4, dependsOnId: 3 } },
        update: {},
        create: { resourceId: 4, dependsOnId: 3, isRequired: false },
    });

    // Auditorium (id=9) requires Projector Kit A (id=10) - needs AV equipment
    await prisma.resourceDependency.upsert({
        where: { resourceId_dependsOnId: { resourceId: 9, dependsOnId: 10 } },
        update: {},
        create: { resourceId: 9, dependsOnId: 10, isRequired: true },
    });

    console.log('✅ Seeded resource dependencies');

    await prisma.$disconnect();
}

seed().catch(console.error);
