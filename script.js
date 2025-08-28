const firebaseConfig = {
  apiKey: "AIzaSyA5zLQ84Jcv-isUvHFAouZe3kr7kZr06ys",
  authDomain: "studentcareandsupportsystem.firebaseapp.com",
  projectId: "studentcareandsupportsystem",
  storageBucket: "studentcareandsupportsystem.firebasestorage.app",
  messagingSenderId: "115314796195",
  appId: "1:115314796195:web:dd8651af2db9a4ae73c116",
  measurementId: "G-WWTFGHVEK9"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = firebase.firestore();

        try {
            firebase.initializeApp(firebaseConfig);
            db = firebase.firestore();
            getAnalytics(app);
            isFirebaseConnected = true;
            updateConnectionStatus('connected');
        } catch (error) {
            console.log('Firebase demo mode - using local storage');
            updateConnectionStatus('demo');
        }

        // Local storage fallback for demo
        const localData = {
            students: JSON.parse(localStorage.getItem('students') || '[]'),
            cases: JSON.parse(localStorage.getItem('cases') || '[]')
        };

        function updateConnectionStatus(status) {
            const statusElement = document.getElementById('connectionStatus');
            if (status === 'connected') {
                statusElement.innerHTML = '🟢 เชื่อมต่อ Firebase';
                statusElement.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800';
            } else if (status === 'demo') {
                statusElement.innerHTML = '🟡 โหมดทดสอบ (Local Storage)';
                statusElement.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800';
            } else {
                statusElement.innerHTML = '🔴 ไม่สามารถเชื่อมต่อได้';
                statusElement.className = 'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800';
            }
        }

        // Tab management
        function showTab(tabName) {
            // Hide all tab contents
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.add('hidden');
            });
            
            // Remove active class from all tabs
            document.querySelectorAll('[id$="Tab"]').forEach(tab => {
                tab.className = 'px-6 py-4 text-sm font-medium text-gray-500 hover:text-gray-700';
            });
            
            // Show selected tab content
            document.getElementById(tabName + 'Content').classList.remove('hidden');
            
            // Add active class to selected tab
            document.getElementById(tabName + 'Tab').className = 'px-6 py-4 text-sm font-medium text-blue-600 border-b-2 border-blue-600 bg-blue-50';
            
            // Load data for the selected tab
            if (tabName === 'dashboard') {
                loadDashboard();
            } else if (tabName === 'students') {
                loadStudents();
            } else if (tabName === 'cases') {
                loadCases();
            } else if (tabName === 'reports') {
                loadReports();
            }
        }

        // Student management
        function showAddStudentForm() {
            document.getElementById('addStudentForm').classList.remove('hidden');
        }

        function hideAddStudentForm() {
            document.getElementById('addStudentForm').classList.add('hidden');
            clearStudentForm();
        }

        function clearStudentForm() {
            document.getElementById('studentId').value = '';
            document.getElementById('studentName').value = '';
            document.getElementById('studentGrade').value = '';
            document.getElementById('studentPhone').value = '';
        }

        async function addStudent() {
            const studentData = {
                id: document.getElementById('studentId').value,
                name: document.getElementById('studentName').value,
                grade: document.getElementById('studentGrade').value,
                phone: document.getElementById('studentPhone').value,
                createdAt: new Date().toISOString()
            };

            if (!studentData.id || !studentData.name || !studentData.grade) {
                alert('กรุณากรอกข้อมูลให้ครบถ้วน');
                return;
            }

            try {
                if (isFirebaseConnected) {
                    await setDoc(doc(db, "students", studentData.id), studentData);
                } else {
                    // Local storage fallback
                    localData.students.push(studentData);
                    localStorage.setItem('students', JSON.stringify(localData.students));
                }
                
                hideAddStudentForm();
                loadStudents();
                loadDashboard();
                alert('เพิ่มข้อมูลนักเรียนเรียบร้อยแล้ว');
            } catch (error) {
                console.error('Error adding student:', error);
                alert('เกิดข้อผิดพลาดในการเพิ่มข้อมูล');
            }
        }

        async function loadStudents() {
            const studentsList = document.getElementById('studentsList');
            
            try {
                let students = [];
                
                if (isFirebaseConnected) {
                    const snapshot = await getDocs(collection(db, "students"));
                    students = snapshot.docs.map(doc => doc.data());
                } else {
                    students = localData.students;
                }

                if (students.length === 0) {
                    studentsList.innerHTML = `
                        <div class="text-center text-gray-500 py-8">
                            <p>ยังไม่มีข้อมูลนักเรียน</p>
                            <p class="text-sm">คลิกปุ่ม "เพิ่มนักเรียน" เพื่อเริ่มต้น</p>
                        </div>
                    `;
                    return;
                }

                studentsList.innerHTML = students.map(student => `
                    <div class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div class="flex justify-between items-start">
                            <div class="flex-1">
                                <div class="flex items-center space-x-3">
                                    <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                        <span class="text-blue-600 font-bold">👤</span>
                                    </div>
                                    <div>
                                        <h4 class="font-semibold text-gray-800">${student.name}</h4>
                                        <p class="text-sm text-gray-600">รหัส: ${student.id} | ชั้น: ${student.grade}</p>
                                        ${student.phone ? `<p class="text-sm text-gray-600">📞 ${student.phone}</p>` : ''}
                                    </div>
                                </div>
                            </div>
                            <div class="flex space-x-2">
                                <button onclick="createCaseForStudent('${student.id}')" class="text-blue-600 hover:text-blue-800 text-sm font-medium">
                                    📋 สร้างเคส
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('');

                // Update student dropdown in case form
                updateStudentDropdown(students);
                
            } catch (error) {
                console.error('Error loading students:', error);
                studentsList.innerHTML = '<div class="text-center text-red-500 py-8">เกิดข้อผิดพลาดในการโหลดข้อมูล</div>';
            }
        }

        function updateStudentDropdown(students) {
            const dropdown = document.getElementById('caseStudentId');
            dropdown.innerHTML = '<option value="">เลือกนักเรียน</option>' + 
                students.map(student => `<option value="${student.id}">${student.name} (${student.id})</option>`).join('');
        }

        // Case management
        function showAddCaseForm() {
            document.getElementById('addCaseForm').classList.remove('hidden');
        }

        function hideAddCaseForm() {
            document.getElementById('addCaseForm').classList.add('hidden');
            clearCaseForm();
        }

        function clearCaseForm() {
            document.getElementById('caseStudentId').value = '';
            document.getElementById('caseType').value = '';
            document.getElementById('casePriority').value = 'ปกติ';
            document.getElementById('caseAssignee').value = '';
            document.getElementById('caseDescription').value = '';
        }

        function createCaseForStudent(studentId) {
            showTab('cases');
            showAddCaseForm();
            document.getElementById('caseStudentId').value = studentId;
        }

        async function addCase() {
            const caseData = {
                id: 'CASE' + Date.now(),
                studentId: document.getElementById('caseStudentId').value,
                type: document.getElementById('caseType').value,
                priority: document.getElementById('casePriority').value,
                assignee: document.getElementById('caseAssignee').value,
                description: document.getElementById('caseDescription').value,
                status: 'รอดำเนินการ',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            if (!caseData.studentId || !caseData.type || !caseData.description) {
                alert('กรุณากรอกข้อมูลให้ครบถ้วน');
                return;
            }

            try {
                if (isFirebaseConnected) {
                    await db.collection('cases').doc(caseData.id).set(caseData);
                } else {
                    localData.cases.push(caseData);
                    localStorage.setItem('cases', JSON.stringify(localData.cases));
                }
                
                hideAddCaseForm();
                loadCases();
                loadDashboard();
                alert('สร้างเคสเรียบร้อยแล้ว');
            } catch (error) {
                console.error('Error adding case:', error);
                alert('เกิดข้อผิดพลาดในการสร้างเคส');
            }
        }

        async function loadCases() {
            const casesList = document.getElementById('casesList');
            
            try {
                let cases = [];
                let students = [];
                
                if (isFirebaseConnected) {
                    const [casesSnapshot, studentsSnapshot] = await Promise.all([
                        db.collection('cases').orderBy('createdAt', 'desc').get(),
                        db.collection('students').get()
                    ]);
                    cases = casesSnapshot.docs.map(doc => doc.data());
                    students = studentsSnapshot.docs.map(doc => doc.data());
                } else {
                    cases = [...localData.cases].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                    students = localData.students;
                }

                if (cases.length === 0) {
                    casesList.innerHTML = `
                        <div class="text-center text-gray-500 py-8">
                            <p>ยังไม่มีเคสช่วยเหลือ</p>
                            <p class="text-sm">คลิกปุ่ม "สร้างเคสใหม่" เพื่อเริ่มต้น</p>
                        </div>
                    `;
                    return;
                }

                casesList.innerHTML = cases.map(caseItem => {
                    const student = students.find(s => s.id === caseItem.studentId);
                    const studentName = student ? student.name : 'ไม่พบข้อมูล';
                    const priorityColor = caseItem.priority === 'ฉุกเฉิน' ? 'red' : caseItem.priority === 'เร่งด่วน' ? 'yellow' : 'gray';
                    const statusColor = caseItem.status === 'เสร็จสิ้น' ? 'green' : caseItem.status === 'กำลังดำเนินการ' ? 'blue' : 'yellow';
                    
                    return `
                        <div class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div class="flex justify-between items-start mb-3">
                                <div class="flex-1">
                                    <div class="flex items-center space-x-3 mb-2">
                                        <span class="text-lg">📋</span>
                                        <div>
                                            <h4 class="font-semibold text-gray-800">${caseItem.id}</h4>
                                            <p class="text-sm text-gray-600">นักเรียน: ${studentName} (${caseItem.studentId})</p>
                                        </div>
                                    </div>
                                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                        <div>
                                            <span class="text-gray-500">ประเภท:</span>
                                            <span class="ml-1 font-medium">${caseItem.type}</span>
                                        </div>
                                        <div>
                                            <span class="text-gray-500">ความเร่งด่วน:</span>
                                            <span class="ml-1 px-2 py-1 rounded-full text-xs font-medium bg-${priorityColor}-100 text-${priorityColor}-800">${caseItem.priority}</span>
                                        </div>
                                        <div>
                                            <span class="text-gray-500">สถานะ:</span>
                                            <span class="ml-1 px-2 py-1 rounded-full text-xs font-medium bg-${statusColor}-100 text-${statusColor}-800">${caseItem.status}</span>
                                        </div>
                                        <div>
                                            <span class="text-gray-500">ผู้รับผิดชอบ:</span>
                                            <span class="ml-1 font-medium">${caseItem.assignee || 'ยังไม่ระบุ'}</span>
                                        </div>
                                    </div>
                                    <div class="mt-2">
                                        <p class="text-sm text-gray-700">${caseItem.description}</p>
                                    </div>
                                </div>
                                <div class="flex space-x-2 ml-4">
                                    <button onclick="updateCaseStatus('${caseItem.id}')" class="text-blue-600 hover:text-blue-800 text-sm font-medium">
                                        🔄 อัปเดต
                                    </button>
                                </div>
                            </div>
                            <div class="text-xs text-gray-500 border-t pt-2">
                                สร้างเมื่อ: ${new Date(caseItem.createdAt).toLocaleString('th-TH')}
                            </div>
                        </div>
                    `;
                }).join('');
                
            } catch (error) {
                console.error('Error loading cases:', error);
                casesList.innerHTML = '<div class="text-center text-red-500 py-8">เกิดข้อผิดพลาดในการโหลดข้อมูล</div>';
            }
        }

        async function updateCaseStatus(caseId) {
            const newStatus = prompt('เลือกสถานะใหม่:\n1. รอดำเนินการ\n2. กำลังดำเนินการ\n3. เสร็จสิ้น\n\nกรุณาพิมพ์หมายเลข (1-3):');
            
            const statusMap = {
                '1': 'รอดำเนินการ',
                '2': 'กำลังดำเนินการ',
                '3': 'เสร็จสิ้น'
            };
            
            if (!statusMap[newStatus]) {
                alert('กรุณาเลือกสถานะที่ถูกต้อง');
                return;
            }

            try {
                if (isFirebaseConnected) {
                    await updateDoc(doc(db, "cases", caseId), {
                        status: statusMap[newStatus],
                        updatedAt: new Date().toISOString()
                        });
                } else {
                    const caseIndex = localData.cases.findIndex(c => c.id === caseId);
                    if (caseIndex !== -1) {
                        localData.cases[caseIndex].status = statusMap[newStatus];
                        localData.cases[caseIndex].updatedAt = new Date().toISOString();
                        localStorage.setItem('cases', JSON.stringify(localData.cases));
                    }
                }
                
                loadCases();
                loadDashboard();
                alert('อัปเดตสถานะเรียบร้อยแล้ว');
            } catch (error) {
                console.error('Error updating case:', error);
                alert('เกิดข้อผิดพลาดในการอัปเดต');
            }
        }

        // Dashboard
        async function loadDashboard() {
            try {
                let students = [];
                let cases = [];
                
                if (isFirebaseConnected) {
                    const [studentsSnapshot, casesSnapshot] = await Promise.all([
                        db.collection('students').get(),
                        db.collection('cases').get()
                    ]);
                    students = studentsSnapshot.docs.map(doc => doc.data());
                    cases = casesSnapshot.docs.map(doc => doc.data());
                } else {
                    students = localData.students;
                    cases = localData.cases;
                }

                // Update dashboard stats
                document.getElementById('totalStudents').textContent = students.length;
                document.getElementById('pendingCases').textContent = cases.filter(c => c.status === 'รอดำเนินการ').length;
                document.getElementById('completedCases').textContent = cases.filter(c => c.status === 'เสร็จสิ้น').length;
                document.getElementById('urgentCases').textContent = cases.filter(c => c.priority === 'ฉุกเฉิน' || c.priority === 'เร่งด่วน').length;

                // Load recent cases
                const recentCases = cases.slice(0, 5);
                const recentCasesList = document.getElementById('recentCasesList');
                
                if (recentCases.length === 0) {
                    recentCasesList.innerHTML = `
                        <div class="text-center text-gray-500 py-8">
                            <p>ยังไม่มีข้อมูลเคส</p>
                            <p class="text-sm">เริ่มต้นโดยการเพิ่มนักเรียนและสร้างเคสใหม่</p>
                        </div>
                    `;
                } else {
                    recentCasesList.innerHTML = recentCases.map(caseItem => {
                        const student = students.find(s => s.id === caseItem.studentId);
                        const studentName = student ? student.name : 'ไม่พบข้อมูล';
                        const priorityColor = caseItem.priority === 'ฉุกเฉิน' ? 'red' : caseItem.priority === 'เร่งด่วน' ? 'yellow' : 'gray';
                        
                        return `
                            <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div class="flex items-center space-x-3">
                                    <span class="text-lg">📋</span>
                                    <div>
                                        <p class="font-medium text-gray-800">${caseItem.id}</p>
                                        <p class="text-sm text-gray-600">${studentName} - ${caseItem.type}</p>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <span class="px-2 py-1 rounded-full text-xs font-medium bg-${priorityColor}-100 text-${priorityColor}-800">${caseItem.priority}</span>
                                    <p class="text-xs text-gray-500 mt-1">${new Date(caseItem.createdAt).toLocaleDateString('th-TH')}</p>
                                </div>
                            </div>
                        `;
                    }).join('');
                }
                
            } catch (error) {
                console.error('Error loading dashboard:', error);
            }
        }

        // Reports
        async function loadReports() {
            try {
                let cases = [];
                let students = [];
                
                if (isFirebaseConnected) {
                    const [casesSnapshot, studentsSnapshot] = await Promise.all([
                        db.collection('cases').get(),
                        db.collection('students').get()
                    ]);
                    cases = casesSnapshot.docs.map(doc => doc.data());
                    students = studentsSnapshot.docs.map(doc => doc.data());
                } else {
                    cases = localData.cases;
                    students = localData.students;
                }

                // Problem type statistics
                const problemTypes = {};
                cases.forEach(caseItem => {
                    problemTypes[caseItem.type] = (problemTypes[caseItem.type] || 0) + 1;
                });

                const problemTypeStats = document.getElementById('problemTypeStats');
                if (Object.keys(problemTypes).length === 0) {
                    problemTypeStats.innerHTML = '<div class="text-center text-gray-500 py-8"><p>ยังไม่มีข้อมูลสถิติ</p></div>';
                } else {
                    problemTypeStats.innerHTML = Object.entries(problemTypes).map(([type, count]) => `
                        <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <span class="font-medium">${type}</span>
                            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium">${count} เคส</span>
                        </div>
                    `).join('');
                }

                // Grade statistics
                const gradeStats = {};
                cases.forEach(caseItem => {
                    const student = students.find(s => s.id === caseItem.studentId);
                    if (student) {
                        gradeStats[student.grade] = (gradeStats[student.grade] || 0) + 1;
                    }
                });

                const gradeStatsElement = document.getElementById('gradeStats');
                if (Object.keys(gradeStats).length === 0) {
                    gradeStatsElement.innerHTML = '<div class="text-center text-gray-500 py-8"><p>ยังไม่มีข้อมูลสถิติ</p></div>';
                } else {
                    gradeStatsElement.innerHTML = Object.entries(gradeStats).map(([grade, count]) => `
                        <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <span class="font-medium">${grade}</span>
                            <span class="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium">${count} เคส</span>
                        </div>
                    `).join('');
                }
                
            } catch (error) {
                console.error('Error loading reports:', error);
            }
        }

        function hideFirebaseNotice() {
            document.getElementById('firebaseNotice').style.display = 'none';
        }

        // Initialize the app
        document.addEventListener('DOMContentLoaded', function() {
            loadDashboard();
        });