function readPaginatedResponse(responseData, resourceName) {
  const envelope = responseData && typeof responseData === 'object'
    ? responseData
    : {};
  const pageData = envelope.data !== undefined ? envelope.data : envelope;
  const items = Array.isArray(pageData) ? pageData : pageData?.content;
  const totalPages = Array.isArray(pageData)
    ? envelope.totalPages
    : pageData?.totalPages ?? envelope.totalPages;

  if (!Array.isArray(items)) {
    throw new TypeError(`Expected ${resourceName} data to be an array or contain a content array`);
  }
  if (!Number.isInteger(totalPages) || totalPages < 0) {
    throw new TypeError(`Expected ${resourceName} pagination metadata to include totalPages`);
  }

  return { items, totalPages };
}

function renderPaginationControls(container, currentPage, totalPages, onPageChange) {
  container.replaceChildren();
  container.hidden = totalPages <= 1;

  if (totalPages <= 1) {
    return;
  }

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Pagination');
  const list = document.createElement('ul');
  list.className = 'pagination justify-content-center mb-0';

  function addPageButton(label, page, options = {}) {
    const item = document.createElement('li');
    item.className = `page-item${options.active ? ' active' : ''}${options.disabled ? ' disabled' : ''}`;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'page-link';
    button.textContent = label;
    button.disabled = options.disabled || false;
    if (options.active) {
      button.setAttribute('aria-current', 'page');
    } else if (Number.isInteger(page)) {
      button.setAttribute('aria-label', `Go to page ${page + 1}`);
      button.addEventListener('click', () => onPageChange(page));
    }

    item.appendChild(button);
    list.appendChild(item);
  }

  addPageButton('Previous', currentPage - 1, { disabled: currentPage === 0 });

  const visiblePages = new Set([0, totalPages - 1]);
  for (let page = Math.max(1, currentPage - 2); page <= Math.min(totalPages - 2, currentPage + 2); page++) {
    visiblePages.add(page);
  }

  let previousPage = -1;
  [...visiblePages].sort((left, right) => left - right).forEach(page => {
    if (page - previousPage > 1) {
      const gap = document.createElement('li');
      gap.className = 'page-item disabled';
      gap.innerHTML = '<span class="page-link" aria-hidden="true">&hellip;</span>';
      list.appendChild(gap);
    }
    addPageButton(String(page + 1), page, { active: page === currentPage });
    previousPage = page;
  });

  addPageButton('Next', currentPage + 1, { disabled: currentPage >= totalPages - 1 });
  nav.appendChild(list);
  container.appendChild(nav);
}
