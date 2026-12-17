const renderProfileWithInstitutionalData = profile;
profile = async function renderProfile(root) {
  await renderProfileWithInstitutionalData(root);
  if (!['student', 'staff'].includes(role)) return;

  try {
    const { type, profile: current, options } = await request('/auth/academic-profile');
    const student = type === 'student';
    const dateValue = value => value ? new Date(value).toISOString().slice(0, 10) : '';
    const panel = document.createElement('div');
    panel.className = 'panel mt-4';
    panel.innerHTML = `<h2 class="h5">${student ? 'Student record' : 'Staff record'}</h2>
      <p class="text-secondary">Keep your institutional identification and department details current.</p>
      <form id="member-profile" class="row g-3">
      ${student ? `
        <div class="col-md-3"><input name="student_number" class="form-control" placeholder="Student number" value="${escapeHtml(current?.student_number || '')}" required></div>
        <div class="col-md-3"><select name="course_id" class="form-select"><option value="">Course</option>${options.courses.map(x => `<option value="${x.course_id}" ${Number(current?.course_id) === x.course_id ? 'selected' : ''}>${escapeHtml(x.code)} · ${escapeHtml(x.name)}</option>`).join('')}</select></div>
        <div class="col-md-3"><select name="academic_year_id" class="form-select"><option value="">Academic year</option>${options.academicYears.map(x => `<option value="${x.academic_year_id}" ${Number(current?.academic_year_id) === x.academic_year_id ? 'selected' : ''}>${escapeHtml(x.name)}</option>`).join('')}</select></div>
        <div class="col-md-3"><input name="level" class="form-control" placeholder="Study level" value="${escapeHtml(current?.level || '')}"></div>
        <div class="col-md-4"><input name="enrollment_date" type="date" class="form-control" value="${dateValue(current?.enrollment_date)}"></div>
        <div class="col-md-4"><input name="expected_graduation" type="date" class="form-control" value="${dateValue(current?.expected_graduation)}"></div>` : `
        <div class="col-md-3"><input name="employee_number" class="form-control" placeholder="Employee number" value="${escapeHtml(current?.employee_number || '')}" required></div>
        <div class="col-md-3"><select name="employment_type" class="form-select"><option value="lecturer" ${current?.employment_type === 'lecturer' ? 'selected' : ''}>Lecturer</option><option value="other_staff" ${current?.employment_type === 'other_staff' ? 'selected' : ''}>Other staff</option></select></div>
        <div class="col-md-3"><input name="position" class="form-control" placeholder="Position" value="${escapeHtml(current?.position || '')}"></div>
        <div class="col-md-3"><input name="hire_date" type="date" class="form-control" value="${dateValue(current?.hire_date)}"></div>`}
        <div class="col-md-4"><select name="department_id" class="form-select"><option value="">Department</option>${options.departments.map(x => `<option value="${x.department_id}" ${Number(current?.department_id) === x.department_id ? 'selected' : ''}>${escapeHtml(x.code)} · ${escapeHtml(x.name)}</option>`).join('')}</select></div>
        <div class="col-12"><button class="btn btn-success">Save institutional profile</button></div>
      </form>`;
    root.append(panel);
    panel.querySelector('#member-profile').onsubmit = async event => {
      event.preventDefault();
      try {
        await request('/auth/academic-profile', { method: 'PUT', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) });
        toast('Institutional profile saved');
        profile(root);
      } catch (error) { toast(error.message, false); }
    };
  } catch (error) { toast(error.message, false); }
};
