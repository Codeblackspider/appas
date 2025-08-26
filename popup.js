const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('csvFileInput');
const submitBtn = document.getElementById('submitBtn');
const downloadBtn = document.getElementById('downloadBtn');
const firstNameInput = document.getElementById('firstNameInput');
const nameFieldSelect = document.getElementById('nameFieldSelect');
const contactFieldSelect = document.getElementById('contactFieldSelect');

let processedVCard = '';

// Populate the field selectors once CSV headers are known
function populateFieldSelectors(headers) {
  nameFieldSelect.innerHTML = '';
  contactFieldSelect.innerHTML = '';

  headers.forEach((h) => {
    let optionName = document.createElement('option');
    optionName.value = h;
    optionName.textContent = h;
    nameFieldSelect.appendChild(optionName);

    let optionContact = document.createElement('option');
    optionContact.value = h;
    optionContact.textContent = h;
    contactFieldSelect.appendChild(optionContact);
  });

  nameFieldSelect.disabled = false;
  contactFieldSelect.disabled = false;
}

// Update submit button state based on file input
function updateSubmitState() {
  if (fileInput.files.length > 0) {
    submitBtn.disabled = false;
  } else {
    submitBtn.disabled = true;
    downloadBtn.style.display = 'none';
    nameFieldSelect.innerHTML = '';
    contactFieldSelect.innerHTML = '';
    nameFieldSelect.disabled = true;
    contactFieldSelect.disabled = true;
  }
}

dropArea.addEventListener('click', () => fileInput.click());
dropArea.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
  dropArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

dropArea.addEventListener('dragover', () => {
  dropArea.classList.add('dragover');
});

dropArea.addEventListener('dragleave', () => {
  dropArea.classList.remove('dragover');
});

dropArea.addEventListener('drop', (e) => {
  dropArea.classList.remove('dragover');
  if (e.dataTransfer.files.length) {
    fileInput.files = e.dataTransfer.files;
    updateSubmitState();
    readAndPopulateSelectors(fileInput.files[0]);
  }
});

fileInput.addEventListener('change', () => {
  updateSubmitState();
  if (fileInput.files.length) {
    readAndPopulateSelectors(fileInput.files[0]);
  }
});

firstNameInput.addEventListener('input', updateSubmitState);

function readAndPopulateSelectors(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const text = e.target.result;
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
    if (lines.length === 0) {
      alert('Empty or invalid CSV file');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim());
    if (headers.length < 2) {
      alert('CSV must have at least two columns');
      return;
    }
    populateFieldSelectors(headers);
  };
  reader.readAsText(file);
}

submitBtn.addEventListener('click', () => {
  const file = fileInput.files[0];
  const firstName = firstNameInput.value.trim();
  const nameField = nameFieldSelect.value.trim();
  const contactField = contactFieldSelect.value.trim();

  if (!file) {
    alert('Please upload a CSV file first');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('File size exceeds 5MB limit.');
    return;
  }
  if (!nameField || !contactField) {
    alert('Please select both name and contact columns.');
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const text = e.target.result;
    const processed = processCsvToVCardCustom(text, firstName, nameField, contactField);
    if (processed) {
      processedVCard = processed;
      downloadBtn.style.display = 'inline-block';
    }
  };
  reader.readAsText(file);
});

downloadBtn.addEventListener('click', () => {
  const blob = new Blob([processedVCard], { type: 'text/vcard' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'contacts.vcf';
  a.click();
  URL.revokeObjectURL(url);
});

function processCsvToVCardCustom(csvText, firstName, nameField, contactField) {
  const lines = csvText.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) {
    alert('CSV must have at least one data row');
    return null;
  }
  const headers = lines[0].split(',').map((h) => h.trim());
  const nameIndex = headers.indexOf(nameField);
  const contactIndex = headers.indexOf(contactField);

  if (contactIndex === -1 || nameIndex === -1) {
    alert(`CSV must contain columns: "${nameField}" and "${contactField}"`);
    return null;
  }

  let vcardEntries = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    if (cols.length > Math.max(contactIndex, nameIndex)) {
      const originalName = cols[nameIndex].trim();
      const contact = cols[contactIndex].trim();
      if (originalName && contact) {
        const fullName = firstName ? firstName + ' ' + originalName : originalName;
        vcardEntries.push(
          `BEGIN:VCARD\nVERSION:3.0\nFN:${fullName}\nTEL;TYPE=CELL:${contact}\nEND:VCARD`
        );
      }
    }
  }
  return vcardEntries.join('\n');
}
