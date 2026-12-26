(() => {
  const state = {
    items: [],
    projects: [],
    pages: [],
    adminKey: sessionStorage.getItem("octoberLibraAdminKey") || "",
    connected: false,
    previewObjectUrl: "",
  };

  const el = {
    adminKey: document.getElementById("adminKey"),
    connectButton: document.getElementById("connectButton"),
    authStatus: document.getElementById("authStatus"),
    sitePageCount: document.getElementById("sitePageCount"),
    pagesTabButton: document.getElementById("pagesTabButton"),
    galleryTabButton: document.getElementById("galleryTabButton"),
    pagesWorkspace: document.getElementById("pagesWorkspace"),
    galleryWorkspace: document.getElementById("galleryWorkspace"),
    addPageButton: document.getElementById("addPageButton"),
    pageSearchInput: document.getElementById("pageSearchInput"),
    pageStatusFilter: document.getElementById("pageStatusFilter"),
    pagesState: document.getElementById("pagesState"),
    pageList: document.getElementById("pageList"),
    addProjectButton: document.getElementById("addProjectButton"),
    addImageButton: document.getElementById("addImageButton"),
    projectCount: document.getElementById("projectCount"),
    imageCount: document.getElementById("imageCount"),
    exteriorCount: document.getElementById("exteriorCount"),
    interiorCount: document.getElementById("interiorCount"),
    projectFilter: document.getElementById("projectFilter"),
    categoryFilter: document.getElementById("categoryFilter"),
    searchInput: document.getElementById("searchInput"),
    galleryState: document.getElementById("galleryState"),
    adminGallery: document.getElementById("adminGallery"),

    projectDialog: document.getElementById("projectDialog"),
    projectForm: document.getElementById("projectForm"),
    projectDialogTitle: document.getElementById("projectDialogTitle"),
    closeProjectDialogButton: document.getElementById("closeProjectDialogButton"),
    cancelProjectDialogButton: document.getElementById("cancelProjectDialogButton"),
    editingProjectId: document.getElementById("editingProjectId"),
    projectName: document.getElementById("projectName"),
    projectLocation: document.getElementById("projectLocation"),
    projectDescription: document.getElementById("projectDescription"),
    projectFormStatus: document.getElementById("projectFormStatus"),
    saveProjectButton: document.getElementById("saveProjectButton"),
    deleteProjectButton: document.getElementById("deleteProjectButton"),

    dialog: document.getElementById("imageDialog"),
    form: document.getElementById("imageForm"),
    dialogTitle: document.getElementById("dialogTitle"),
    closeDialogButton: document.getElementById("closeDialogButton"),
    cancelDialogButton: document.getElementById("cancelDialogButton"),
    editingId: document.getElementById("editingId"),
    imageProject: document.getElementById("imageProject"),
    imageTitle: document.getElementById("imageTitle"),
    imageCategory: document.getElementById("imageCategory"),
    imageOrder: document.getElementById("imageOrder"),
    imageFile: document.getElementById("imageFile"),
    imageFileLabel: document.getElementById("imageFileLabel"),
    imageDescription: document.getElementById("imageDescription"),
    imagePreview: document.getElementById("imagePreview"),
    formStatus: document.getElementById("formStatus"),
    saveImageButton: document.getElementById("saveImageButton"),

    pageDialog: document.getElementById("pageDialog"),
    pageForm: document.getElementById("pageForm"),
    pageDialogTitle: document.getElementById("pageDialogTitle"),
    closePageDialogButton: document.getElementById("closePageDialogButton"),
    cancelPageDialogButton: document.getElementById("cancelPageDialogButton"),
    editingPageFilename: document.getElementById("editingPageFilename"),
    pageFilename: document.getElementById("pageFilename"),
    pageHtml: document.getElementById("pageHtml"),
    pagePreviewWrap: document.getElementById("pagePreviewWrap"),
    pagePreviewFrame: document.getElementById("pagePreviewFrame"),
    closePagePreviewButton: document.getElementById("closePagePreviewButton"),
    previewPageButton: document.getElementById("previewPageButton"),
    pageFormStatus: document.getElementById("pageFormStatus"),
    savePageButton: document.getElementById("savePageButton"),
    deletePageButton: document.getElementById("deletePageButton"),
    restorePageButton: document.getElementById("restorePageButton"),
    resetPageButton: document.getElementById("resetPageButton"),
  };

  el.adminKey.value = state.adminKey;

  el.connectButton.addEventListener("click", connectAdmin);
  el.adminKey.addEventListener("keydown", (event) => {
    if (event.key === "Enter") connectAdmin();
  });
  el.addProjectButton.addEventListener("click", () => openProjectEditor());
  el.addImageButton.addEventListener("click", () => openImageEditor());
  el.pagesTabButton.addEventListener("click", () => switchWorkspace("pages"));
  el.galleryTabButton.addEventListener("click", () => switchWorkspace("gallery"));
  el.addPageButton.addEventListener("click", () => openPageEditor());
  el.pageSearchInput.addEventListener("input", renderPages);
  el.pageStatusFilter.addEventListener("change", renderPages);
  el.pageList.addEventListener("click", handlePageAction);
  el.projectFilter.addEventListener("change", renderGallery);
  el.categoryFilter.addEventListener("change", renderGallery);
  el.searchInput.addEventListener("input", renderGallery);
  el.adminGallery.addEventListener("click", handleGalleryAction);

  el.closeProjectDialogButton.addEventListener("click", closeProjectEditor);
  el.cancelProjectDialogButton.addEventListener("click", closeProjectEditor);
  el.projectForm.addEventListener("submit", saveProject);
  el.deleteProjectButton.addEventListener("click", deleteProject);
  el.projectDialog.addEventListener("click", (event) => {
    if (event.target === el.projectDialog) closeProjectEditor();
  });

  el.closeDialogButton.addEventListener("click", closeImageEditor);
  el.cancelDialogButton.addEventListener("click", closeImageEditor);
  el.imageFile.addEventListener("change", previewSelectedImage);
  el.form.addEventListener("submit", saveImage);
  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) closeImageEditor();
  });

  el.closePageDialogButton.addEventListener("click", closePageEditor);
  el.cancelPageDialogButton.addEventListener("click", closePageEditor);
  el.pageForm.addEventListener("submit", savePage);
  el.previewPageButton.addEventListener("click", previewPageDraft);
  el.closePagePreviewButton.addEventListener("click", closePagePreview);
  el.deletePageButton.addEventListener("click", deletePage);
  el.restorePageButton.addEventListener("click", restorePage);
  el.resetPageButton.addEventListener("click", resetPage);
  el.pageDialog.addEventListener("click", (event) => {
    if (event.target === el.pageDialog) closePageEditor();
  });

  loadAll();
  if (state.adminKey) connectAdmin(false);

  async function loadAll() {
    setGalleryState("Loading gallery…", false);
    try {
      const [galleryResponse, projectResponse] = await Promise.all([
        fetch("/api/gallery", { headers: { Accept: "application/json" } }),
        fetch("/api/gallery/projects", { headers: { Accept: "application/json" } }),
      ]);
      if (!galleryResponse.ok) throw new Error(await getErrorMessage(galleryResponse));
      if (!projectResponse.ok) throw new Error(await getErrorMessage(projectResponse));
      const [galleryData, projectData] = await Promise.all([
        galleryResponse.json(),
        projectResponse.json(),
      ]);
      state.items = Array.isArray(galleryData) ? galleryData : [];
      state.projects = Array.isArray(projectData) ? projectData : [];
      updateStats();
      updateProjectControls();
      renderGallery();
    } catch (error) {
      setGalleryState(error.message || "Could not load the gallery.", true);
    }
  }

  async function connectAdmin(showProgress = true) {
    const key = el.adminKey.value.trim();
    if (!key) {
      setStatus(el.authStatus, "Enter the admin key first.", "error");
      return;
    }
    if (showProgress) setStatus(el.authStatus, "Checking access…");
    el.connectButton.disabled = true;
    try {
      const response = await fetch("/api/admin/verify", {
        headers: { "x-admin-key": key, Accept: "application/json" },
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      state.adminKey = key;
      state.connected = true;
      sessionStorage.setItem("octoberLibraAdminKey", key);
      el.addPageButton.disabled = false;
      el.addProjectButton.disabled = false;
      el.addImageButton.disabled = state.projects.length === 0;
      setStatus(el.authStatus, "Connected. Website page and gallery editing is enabled.", "success");
      await loadPages();
      renderGallery();
    } catch (error) {
      state.connected = false;
      el.addPageButton.disabled = true;
      el.addProjectButton.disabled = true;
      el.addImageButton.disabled = true;
      sessionStorage.removeItem("octoberLibraAdminKey");
      setStatus(el.authStatus, error.message || "Admin access failed.", "error");
    } finally {
      el.connectButton.disabled = false;
    }
  }

  function switchWorkspace(name) {
    const showPages = name === "pages";
    el.pagesWorkspace.hidden = !showPages;
    el.galleryWorkspace.hidden = showPages;
    el.pagesTabButton.classList.toggle("active", showPages);
    el.galleryTabButton.classList.toggle("active", !showPages);
    el.pagesTabButton.setAttribute("aria-selected", String(showPages));
    el.galleryTabButton.setAttribute("aria-selected", String(!showPages));
  }

  async function loadPages() {
    if (!state.connected) return;
    setPagesState("Loading website pages…", false);
    try {
      const response = await fetch("/api/admin/pages", { headers: adminHeaders() });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      const data = await response.json();
      state.pages = Array.isArray(data) ? data : [];
      updateStats();
      renderPages();
    } catch (error) {
      setPagesState(error.message || "Could not load website pages.", true);
    }
  }

  function renderPages() {
    if (!state.connected) {
      el.pageList.innerHTML = "";
      setPagesState("Connect as admin to manage pages.", false);
      return;
    }
    const query = el.pageSearchInput.value.trim().toLowerCase();
    const status = el.pageStatusFilter.value;
    const pages = state.pages.filter((page) => {
      const haystack = `${page.title || ""} ${page.filename || ""} ${page.description || ""}`.toLowerCase();
      const queryMatch = !query || haystack.includes(query);
      const statusMatch =
        status === "all" ||
        (status === "published" && !page.isDeleted) ||
        (status === "deleted" && page.isDeleted) ||
        (status === "modified" && page.hasOverride && !page.isCustom) ||
        (status === "custom" && page.isCustom);
      return queryMatch && statusMatch;
    });

    if (!pages.length) {
      el.pageList.innerHTML = "";
      setPagesState(state.pages.length ? "No pages match these filters." : "No website pages were found.", false);
      return;
    }

    el.pagesState.hidden = true;
    el.pageList.innerHTML = pages
      .map((page) => {
        const badges = [
          page.isDeleted ? '<span class="page-badge deleted">Hidden</span>' : '<span class="page-badge">Published</span>',
          page.isCustom ? '<span class="page-badge custom">Custom</span>' : "",
          page.hasOverride && !page.isCustom ? '<span class="page-badge modified">Modified</span>' : "",
        ].join("");
        const viewLink = page.isDeleted
          ? ""
          : `<a class="secondary-button compact-button" href="${escapeHtml(page.url)}" target="_blank" rel="noopener">View</a>`;
        return `
          <article class="page-card${page.isDeleted ? " deleted" : ""}">
            <div>
              <h3>${escapeHtml(page.title || page.filename)}</h3>
              <p><strong>${escapeHtml(page.filename)}</strong>${page.description ? ` · ${escapeHtml(page.description)}` : ""}</p>
              <div class="page-card-meta">${badges}</div>
            </div>
            <div class="page-card-actions">
              ${viewLink}
              <button type="button" class="primary-button compact-button" data-action="edit-page" data-filename="${escapeHtml(page.filename)}">${page.isDeleted ? "Open / restore" : "Edit"}</button>
            </div>
          </article>`;
      })
      .join("");
  }

  async function handlePageAction(event) {
    const button = event.target.closest("button[data-action='edit-page']");
    if (!button || !state.connected) return;
    await openPageEditor(button.dataset.filename);
  }

  async function openPageEditor(filename = "") {
    if (!state.connected) return;
    closePagePreview();
    el.pageForm.reset();
    setStatus(el.pageFormStatus, "");
    el.editingPageFilename.value = "";
    el.pageFilename.readOnly = false;
    el.deletePageButton.hidden = true;
    el.restorePageButton.hidden = true;
    el.resetPageButton.hidden = true;

    if (!filename) {
      el.pageDialogTitle.textContent = "Create website page";
      el.pageFilename.value = "";
      el.pageHtml.value = defaultPageTemplate("New Page");
      el.savePageButton.textContent = "Create page";
      el.pageDialog.showModal();
      return;
    }

    el.pageDialogTitle.textContent = "Loading page…";
    el.pageDialog.showModal();
    setStatus(el.pageFormStatus, "Loading page source…");
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(filename)}`, {
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      const page = await response.json();
      el.editingPageFilename.value = page.filename;
      el.pageFilename.value = page.filename;
      el.pageFilename.readOnly = true;
      el.pageHtml.value = page.html || "";
      el.pageDialogTitle.textContent = page.title || page.filename;
      el.savePageButton.textContent = page.isDeleted ? "Save and publish" : "Save page";
      el.deletePageButton.hidden = page.isDeleted || page.filename === "index.html";
      el.restorePageButton.hidden = !page.isDeleted;
      el.resetPageButton.hidden = !page.canReset || page.isDeleted;
      setStatus(
        el.pageFormStatus,
        page.isDeleted ? "This page is currently hidden. Restore it or save to publish it again." : "",
        page.isDeleted ? "error" : "",
      );
    } catch (error) {
      setStatus(el.pageFormStatus, error.message || "Could not load the page.", "error");
      el.savePageButton.disabled = true;
    }
  }

  function closePageEditor() {
    closePagePreview();
    el.savePageButton.disabled = false;
    if (el.pageDialog.open) el.pageDialog.close();
  }

  function previewPageDraft() {
    if (!el.pageHtml.value.trim()) {
      setStatus(el.pageFormStatus, "Add page HTML before previewing.", "error");
      return;
    }
    el.pagePreviewFrame.srcdoc = el.pageHtml.value;
    el.pagePreviewWrap.hidden = false;
    el.pagePreviewWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closePagePreview() {
    el.pagePreviewWrap.hidden = true;
    el.pagePreviewFrame.removeAttribute("srcdoc");
  }

  async function savePage(event) {
    event.preventDefault();
    if (!state.connected || !el.pageForm.reportValidity()) return;
    const editingFilename = el.editingPageFilename.value;
    const requestedFilename = normalizeClientFilename(el.pageFilename.value);
    if (!requestedFilename) {
      setStatus(el.pageFormStatus, "Use a filename such as services.html.", "error");
      return;
    }
    el.savePageButton.disabled = true;
    setStatus(el.pageFormStatus, editingFilename ? "Saving page…" : "Creating page…");
    try {
      const url = editingFilename
        ? `/api/admin/pages/${encodeURIComponent(editingFilename)}`
        : "/api/admin/pages";
      const response = await fetch(url, {
        method: editingFilename ? "PUT" : "POST",
        headers: adminJsonHeaders(),
        body: JSON.stringify({ filename: requestedFilename, html: el.pageHtml.value }),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closePageEditor();
      await loadPages();
    } catch (error) {
      setStatus(el.pageFormStatus, error.message || "Could not save the page.", "error");
    } finally {
      el.savePageButton.disabled = false;
    }
  }

  async function deletePage() {
    const filename = el.editingPageFilename.value;
    if (!filename || filename === "index.html") return;
    if (!window.confirm(`Hide “${filename}” from the public website? You can restore it later.`)) return;
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(filename)}`, {
        method: "DELETE",
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closePageEditor();
      await loadPages();
    } catch (error) {
      setStatus(el.pageFormStatus, error.message || "Could not hide the page.", "error");
    }
  }

  async function restorePage() {
    const filename = el.editingPageFilename.value;
    if (!filename) return;
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(filename)}/restore`, {
        method: "POST",
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closePageEditor();
      await loadPages();
    } catch (error) {
      setStatus(el.pageFormStatus, error.message || "Could not restore the page.", "error");
    }
  }

  async function resetPage() {
    const filename = el.editingPageFilename.value;
    if (!filename) return;
    if (!window.confirm(`Reset “${filename}” to the original version shipped with the website? Current admin edits will be lost.`)) return;
    try {
      const response = await fetch(`/api/admin/pages/${encodeURIComponent(filename)}/reset`, {
        method: "POST",
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closePageEditor();
      await loadPages();
    } catch (error) {
      setStatus(el.pageFormStatus, error.message || "Could not reset the page.", "error");
    }
  }

  function setPagesState(message, isError) {
    el.pagesState.hidden = false;
    el.pagesState.textContent = message;
    el.pagesState.style.color = isError ? "#b42318" : "";
  }

  function normalizeClientFilename(value) {
    let filename = String(value || "").trim().toLowerCase();
    if (!filename) return "";
    if (!filename.endsWith(".html")) filename += ".html";
    return /^[a-z0-9][a-z0-9-]{0,80}\.html$/.test(filename) ? filename : "";
  }

  function defaultPageTemplate(title) {
    const safeTitle = escapeHtml(title || "New Page");
    return `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <meta name="description" content="${safeTitle} | Olaomegbon Group" />\n  <title>${safeTitle} | Olaomegbon Group</title>\n</head>\n<body>\n  <main>\n    <h1>${safeTitle}</h1>\n    <p>Add your page content here.</p>\n  </main>\n</body>\n</html>\n`;
  }

  function updateStats() {
    el.sitePageCount.textContent = state.pages.filter((page) => !page.isDeleted).length;
    el.projectCount.textContent = state.projects.length;
    el.imageCount.textContent = state.items.length;
    el.exteriorCount.textContent = state.items.filter((item) => item.category === "exterior").length;
    el.interiorCount.textContent = state.items.filter((item) => item.category === "interior").length;
    if (state.connected) el.addImageButton.disabled = state.projects.length === 0;
  }

  function updateProjectControls() {
    const currentFilter = el.projectFilter.value;
    const currentImageProject = el.imageProject.value;
    const projects = [...state.projects].sort((a, b) => a.name.localeCompare(b.name));

    el.projectFilter.innerHTML = [
      '<option value="all">All projects</option>',
      ...projects.map(
        (project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`,
      ),
    ].join("");
    el.projectFilter.value = projects.some((project) => project.id === currentFilter)
      ? currentFilter
      : "all";

    el.imageProject.innerHTML = projects.length
      ? projects
          .map(
            (project) =>
              `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}${project.location ? ` · ${escapeHtml(project.location)}` : ""}</option>`,
          )
          .join("")
      : '<option value="">Create a project first</option>';
    if (projects.some((project) => project.id === currentImageProject)) {
      el.imageProject.value = currentImageProject;
    }
  }

  function renderGallery() {
    const projectId = el.projectFilter.value;
    const category = el.categoryFilter.value;
    const query = el.searchInput.value.trim().toLowerCase();
    const filtered = state.items.filter((item) => {
      const projectMatch = projectId === "all" || item.projectId === projectId;
      const categoryMatch = category === "all" || item.category === category;
      const haystack = `${item.projectName || ""} ${item.title || ""} ${item.projectLocation || ""} ${item.description || ""}`.toLowerCase();
      return projectMatch && categoryMatch && (!query || haystack.includes(query));
    });

    if (!filtered.length) {
      el.adminGallery.innerHTML = "";
      const message = state.items.length
        ? "No images match these filters."
        : state.projects.length
          ? "Projects exist, but no gallery images have been added yet."
          : "Create your first project, then add images to it.";
      setGalleryState(message, false);
      return;
    }

    el.galleryState.hidden = true;
    const grouped = new Map();
    filtered.forEach((item) => {
      if (!grouped.has(item.projectId)) grouped.set(item.projectId, []);
      grouped.get(item.projectId).push(item);
    });

    el.adminGallery.innerHTML = [...grouped.entries()]
      .map(([id, items]) => {
        const project = state.projects.find((entry) => entry.id === id) || {
          id,
          name: items[0]?.projectName || "Untitled project",
          location: items[0]?.projectLocation || "",
        };
        return `
          <section class="project-group">
            <div class="project-heading">
              <div>
                <h3>${escapeHtml(project.name)}</h3>
                <p>${project.location ? escapeHtml(project.location) : "No location set"}</p>
              </div>
              <div class="project-heading-actions">
                <span class="project-count">${items.length} ${items.length === 1 ? "image" : "images"}</span>
                <button type="button" class="secondary-button compact-button" data-action="edit-project" data-project-id="${escapeHtml(project.id)}" ${state.connected ? "" : "disabled"}>Edit project</button>
              </div>
            </div>
            <div class="project-image-grid">
              ${items.map(renderImageCard).join("")}
            </div>
          </section>`;
      })
      .join("");
  }

  function renderImageCard(item) {
    return `
      <article class="image-card">
        <div class="image-card-media">
          <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title || "Project image")}" loading="lazy" />
          <span class="image-category">${escapeHtml(item.category || "general")}</span>
        </div>
        <div class="image-card-body">
          <h4>${escapeHtml(item.title || "Project image")}</h4>
          <p>${escapeHtml(item.description || "No description")}</p>
          <div class="image-card-meta"><span>Order: ${Number(item.order || 0)}</span><span>${escapeHtml(item.projectLocation || "")}</span></div>
          <div class="image-card-actions">
            <button type="button" class="secondary-button" data-action="edit-image" data-id="${escapeHtml(item.id)}" ${state.connected ? "" : "disabled"}>Edit / replace</button>
            <button type="button" class="danger-button" data-action="delete-image" data-id="${escapeHtml(item.id)}" ${state.connected ? "" : "disabled"}>Delete</button>
          </div>
        </div>
      </article>`;
  }

  function handleGalleryAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button || !state.connected) return;
    if (button.dataset.action === "edit-project") {
      const project = state.projects.find((entry) => entry.id === button.dataset.projectId);
      if (project) openProjectEditor(project);
      return;
    }
    const item = state.items.find((entry) => String(entry.id) === button.dataset.id);
    if (!item) return;
    if (button.dataset.action === "edit-image") openImageEditor(item);
    if (button.dataset.action === "delete-image") deleteImage(item);
  }

  function openProjectEditor(project = null) {
    if (!state.connected) return;
    el.projectForm.reset();
    setStatus(el.projectFormStatus, "");
    el.editingProjectId.value = project?.id || "";
    el.projectDialogTitle.textContent = project ? "Edit project" : "New project";
    el.projectName.value = project?.name || "";
    el.projectLocation.value = project?.location || "";
    el.projectDescription.value = project?.description || "";
    el.deleteProjectButton.hidden = !project;
    el.deleteProjectButton.disabled = Boolean(project?.imageCount);
    el.deleteProjectButton.title = project?.imageCount
      ? "Move or delete all images before deleting this project."
      : "Delete this empty project";
    el.projectDialog.showModal();
  }

  function closeProjectEditor() {
    if (el.projectDialog.open) el.projectDialog.close();
  }

  async function saveProject(event) {
    event.preventDefault();
    if (!state.connected || !el.projectForm.reportValidity()) return;
    const editingId = el.editingProjectId.value;
    el.saveProjectButton.disabled = true;
    setStatus(el.projectFormStatus, editingId ? "Saving project…" : "Creating project…");
    try {
      const response = await fetch(
        editingId
          ? `/api/gallery/projects/${encodeURIComponent(editingId)}`
          : "/api/gallery/projects",
        {
          method: editingId ? "PATCH" : "POST",
          headers: adminJsonHeaders(),
          body: JSON.stringify({
            name: el.projectName.value.trim(),
            location: el.projectLocation.value.trim(),
            description: el.projectDescription.value.trim(),
          }),
        },
      );
      if (!response.ok) throw new Error(await getErrorMessage(response));
      const saved = await response.json();
      closeProjectEditor();
      await loadAll();
      el.projectFilter.value = saved.id;
      renderGallery();
    } catch (error) {
      setStatus(el.projectFormStatus, error.message || "Could not save the project.", "error");
    } finally {
      el.saveProjectButton.disabled = false;
    }
  }

  async function deleteProject() {
    const id = el.editingProjectId.value;
    const project = state.projects.find((entry) => entry.id === id);
    if (!project || Number(project.imageCount) > 0) return;
    if (!window.confirm(`Delete the empty project “${project.name}”?`)) return;
    try {
      const response = await fetch(`/api/gallery/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closeProjectEditor();
      await loadAll();
    } catch (error) {
      setStatus(el.projectFormStatus, error.message || "Could not delete the project.", "error");
    }
  }

  function openImageEditor(item = null) {
    if (!state.connected) return;
    if (!state.projects.length) {
      openProjectEditor();
      return;
    }
    clearPreviewObjectUrl();
    el.form.reset();
    setStatus(el.formStatus, "");
    updateProjectControls();
    el.editingId.value = item?.id || "";
    el.dialogTitle.textContent = item ? "Edit project image" : "Add project image";
    el.imageFileLabel.textContent = item ? "Replace image (optional)" : "Image file *";
    el.imageFile.required = !item;
    const filteredProject = el.projectFilter.value !== "all" ? el.projectFilter.value : "";
    el.imageProject.value = item?.projectId || filteredProject || state.projects[0].id;
    el.imageTitle.value = item?.title || "";
    el.imageCategory.value = item?.category || "exterior";
    el.imageOrder.value = Number(item?.order || 0);
    el.imageDescription.value = item?.description || "";
    if (item?.imageUrl) {
      el.imagePreview.innerHTML = `<img src="${escapeHtml(item.imageUrl)}" alt="Current image preview" />`;
    } else {
      el.imagePreview.innerHTML = "<span>No image selected</span>";
    }
    el.dialog.showModal();
  }

  function closeImageEditor() {
    clearPreviewObjectUrl();
    if (el.dialog.open) el.dialog.close();
  }

  function previewSelectedImage() {
    clearPreviewObjectUrl();
    const file = el.imageFile.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setStatus(el.formStatus, "The selected image is larger than 10 MB.", "error");
      el.imageFile.value = "";
      return;
    }
    state.previewObjectUrl = URL.createObjectURL(file);
    el.imagePreview.innerHTML = `<img src="${state.previewObjectUrl}" alt="Selected image preview" />`;
  }

  async function saveImage(event) {
    event.preventDefault();
    if (!state.connected || !el.form.reportValidity()) return;

    const editingId = el.editingId.value;
    const file = el.imageFile.files[0];
    if (!editingId && !file) {
      setStatus(el.formStatus, "Choose an image to upload.", "error");
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setStatus(el.formStatus, "The image must be 10 MB or smaller.", "error");
      return;
    }

    el.saveImageButton.disabled = true;
    setStatus(el.formStatus, editingId ? "Saving changes…" : "Uploading image…");

    try {
      const imageData = file ? await fileToDataUrl(file) : undefined;
      const payload = {
        projectId: el.imageProject.value,
        title: el.imageTitle.value.trim(),
        category: el.imageCategory.value,
        order: Number(el.imageOrder.value || 0),
        description: el.imageDescription.value.trim(),
      };
      if (imageData) payload.imageData = imageData;

      const response = await fetch(
        editingId ? `/api/gallery/${encodeURIComponent(editingId)}` : "/api/gallery",
        {
          method: editingId ? "PATCH" : "POST",
          headers: adminJsonHeaders(),
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) throw new Error(await getErrorMessage(response));
      closeImageEditor();
      await loadAll();
    } catch (error) {
      setStatus(el.formStatus, error.message || "Could not save the image.", "error");
    } finally {
      el.saveImageButton.disabled = false;
    }
  }

  async function deleteImage(item) {
    if (!window.confirm(`Delete “${item.title}” from ${item.projectName}? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        headers: adminHeaders(),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response));
      await loadAll();
    } catch (error) {
      window.alert(error.message || "Could not delete the image.");
    }
  }

  function adminHeaders() {
    return { Accept: "application/json", "x-admin-key": state.adminKey };
  }

  function adminJsonHeaders() {
    return { ...adminHeaders(), "Content-Type": "application/json" };
  }

  function setGalleryState(message, isError) {
    el.galleryState.hidden = false;
    el.galleryState.textContent = message;
    el.galleryState.style.color = isError ? "#b42318" : "";
  }

  function setStatus(element, message, type = "") {
    element.textContent = message;
    element.className = `status-message${type ? ` ${type}` : ""}`;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read the selected image."));
      reader.readAsDataURL(file);
    });
  }

  async function getErrorMessage(response) {
    try {
      const data = await response.json();
      return data.error || `Request failed (${response.status}).`;
    } catch {
      return `Request failed (${response.status}).`;
    }
  }

  function clearPreviewObjectUrl() {
    if (state.previewObjectUrl) URL.revokeObjectURL(state.previewObjectUrl);
    state.previewObjectUrl = "";
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
})();
