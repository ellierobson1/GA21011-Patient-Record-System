// Get references to the HTML elements used by patient record system
const patientForm = document.getElementById("patientForm");
const submitButton = document.getElementById("submitButton");
const formMessage = document.getElementById("formMessage");
const patientList = document.getElementById("patientList");
const searchButton = document.getElementById("searchButton");
const searchResult = document.getElementById("searchResult");
const savedPatients = localStorage.getItem("patients");
const deleteButton = document.getElementById("deleteButton");
const deleteResult = document.getElementById("deleteResult");
const editButton = document.getElementById("editButton");
const recordManagementButtons = document.getElementById("recordManagementButtons");
const manageId = document.getElementById("manageId");
const editResult = document.getElementById("editResult");
const totalPatients = document.getElementById("totalPatients");
const averageBmiMale = document.getElementById("averageBmiMale");
const averageBmiFemale = document.getElementById("averageBmiFemale");
const underweightCount = document.getElementById("underweightCount");
const normalCount = document.getElementById("normalCount");
const overweightCount = document.getElementById("overweightCount");
const obeseCount = document.getElementById("obeseCount");
const female50Plus = document.getElementById("female50Plus");
const sortPatients = document.getElementById("sortPatients");
const filterBmi = document.getElementById("filterBmi");
const filterSex = document.getElementById("filterSex");
const filterAge = document.getElementById("filterAge");
const clearButton = document.getElementById("clearButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const formHeading = document.getElementById("formHeading");
const formInstructions = document.getElementById("formInstructions");
const resetFiltersButton = document.getElementById("resetFiltersButton");
const exportCsvButton = document.getElementById("exportCsvButton");

// Prevent selecting a future date of birth
const dateOfBirthInput = document.getElementById("dateOfBirth");

const todayForDatePicker = new Date();
const localToday =
    todayForDatePicker.getFullYear() + "-" +
    String(todayForDatePicker.getMonth() + 1).padStart(2, "0") + "-" +
    String(todayForDatePicker.getDate()).padStart(2, "0");

dateOfBirthInput.max = localToday;



// Pagination controls
const previousPage = document.getElementById("previousPage");
const nextPage = document.getElementById("nextPage");
const pageInfo = document.getElementById("pageInfo");

let currentPage = 1;
const recordsPerPageSelect = document.getElementById("recordsPerPage");
let recordsPerPage = 10;

// Store patients in an array and track whether a patient is being edited
let patients = [];
let highlightedPatientId = null;
let editingPatientId = null;
let matchingSearchIds = null;
submitButton.textContent = "Add Patient";
clearButton.hidden = false;

// Load saved patient records from Local Storage
if (savedPatients) {
    try {
        const storedPatients = JSON.parse(savedPatients);

        if (Array.isArray(storedPatients)) {
            patients = storedPatients;
        }
    } catch (error) {
        console.error("Could not load saved patient records:", error);
    }
}

// Calculate a patient's current age from their date of birth
function calculateAge(dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(dateOfBirth + "T00:00:00");

    let age = today.getFullYear() - birthDate.getFullYear();

    const birthdayNotReached =
        today.getMonth() < birthDate.getMonth() ||
        (today.getMonth() === birthDate.getMonth() &&
            today.getDate() < birthDate.getDate());

    if (birthdayNotReached) {
        age--;
    }

    return age;
}


// Display patient records on the page
function displayPatients() {
    patientList.innerHTML = "";

    // Keep Show All updated when patient records change
    if (recordsPerPageSelect.value === "all") {
        recordsPerPage = Math.max(1, patients.length);
    }

    // Copy the patient array so sorting does not change the original order
    let patientsToDisplay = [...patients];

    // Show only patients matching the search
    if (matchingSearchIds !== null) {
        patientsToDisplay = patientsToDisplay.filter(function (patient) {
            return matchingSearchIds.includes(patient.patientId);
        });
    }

    // Filter patient records by BMI category
    if (filterBmi.value !== "all") {

        patientsToDisplay = patientsToDisplay.filter(function (patient) {
            return patient.bmiCategory === filterBmi.value;

        });

    }

    // Filter patient records by sex
    if (filterSex.value !== "all") {
        patientsToDisplay = patientsToDisplay.filter(function (patient) {
            return patient.sex === filterSex.value;
        });
    }

    // Filter patient records by age range
    if (filterAge.value !== "all") {
        patientsToDisplay = patientsToDisplay.filter(function (patient) {
            if (!patient.dateOfBirth) {
                return false;
            }

            const age = calculateAge(patient.dateOfBirth);

            if (filterAge.value === "under18") {
                return age < 18;
            } else if (filterAge.value === "18-49") {
                return age >= 18 && age <= 49;
            } else if (filterAge.value === "50-64") {
                return age >= 50 && age <= 64;
            } else if (filterAge.value === "65plus") {
                return age >= 65;
            }

            return true;
        });
    }

    // Sort patient records by surname if sorting option is selected
    if (sortPatients.value === "surnameAZ") {
        patientsToDisplay.sort(function (a, b) {
            return a.lastName.localeCompare(b.lastName);
        });
    }

    if (sortPatients.value === "surnameZA") {
        patientsToDisplay.sort(function (a, b) {
            return b.lastName.localeCompare(a.lastName);
        });
    }

    // Calculate the total pages, keeping at least one page when no records match
    const totalPages = Math.max(1, Math.ceil(patientsToDisplay.length / recordsPerPage));

    // Keep the current page within the available range of pages
    currentPage = Math.min(currentPage, totalPages);

    // Calculate which records to display based on the current page and records per page
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    const patientsOnPage = patientsToDisplay.slice(startIndex, endIndex);

    // Update pagination controls 
    pageInfo.textContent = "Page " + currentPage + " of " + totalPages;
    previousPage.disabled = currentPage === 1;
    nextPage.disabled = currentPage === totalPages;

    // Show the total number of patient records displayed
    const recordCount = document.getElementById("recordCount");
    const firstRecord = patientsOnPage.length === 0 ? 0 : startIndex + 1;
    const lastRecord = startIndex + patientsOnPage.length;

    recordCount.textContent = "Showing " + firstRecord + "–" + lastRecord +
        " of " + patientsToDisplay.length + " patient records.";

    // Display a message to the user when there are no records to show
    if (patientsOnPage.length === 0) {


        if (patients.length === 0) {
            patientList.innerHTML = "<tr><td colspan='7'>No patient records available. Please add a new patient.</td></tr>";
        } else {
            patientList.innerHTML = "<tr><td colspan='7'>No matching patients found. Try a different name or adjust your filters.</td></tr>";
        }
        return;
    }


    patientsOnPage.forEach(function (patient) {

        // Create table row for each patient record
        const patientRow = document.createElement("tr");

        // Highlight the patient table row if it matches the searched patient ID
        if (highlightedPatientId !== null &&
            String(patient.patientId).toLowerCase() === highlightedPatientId.toLowerCase()) {
            patientRow.classList.add("highlighted");
        }

        // Display patient details as text rather than HTML
        const cellValues = [
            patient.patientId,
            patient.firstName + " " + patient.lastName,
            patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : "Not recorded",
            patient.sex,
            patient.bmi ?? "Not recorded",
            patient.bmiCategory || "Not recorded"
        ];

        cellValues.forEach(function (value, index) {
            const cell = document.createElement("td");
            cell.textContent = value;

            // Apply colour coding to the BMI category column
            if (index === 5) {
                const categoryClass = {
                    Underweight: "bmi-underweight",
                    Normal: "bmi-normal",
                    Overweight: "bmi-overweight",
                    Obese: "bmi-obese"
                };

                if (categoryClass[value]) {
                    cell.classList.add(categoryClass[value]);
                }
            }

            patientRow.appendChild(cell);
        });

        // Create the View Details button
        const actionCell = document.createElement("td");
        const detailsButton = document.createElement("button");

        detailsButton.type = "button";
        detailsButton.className = "view-details-button";
        detailsButton.textContent = "View Details";

        actionCell.appendChild(detailsButton);
        patientRow.appendChild(actionCell);

        // Add the patient row to the patient table
        patientList.appendChild(patientRow);

        // Show or hide the patient details when the "View Details" button is clicked
        const viewDetailsButton = detailsButton;
        viewDetailsButton.setAttribute("aria-expanded", "false");
        viewDetailsButton.addEventListener("click", function () {

            // Check if the patient details are already displayed
            const existingDetails = patientRow.nextElementSibling;

            if (existingDetails && existingDetails.classList.contains("patient-details-row")) {
                existingDetails.remove();
                viewDetailsButton.textContent = "View Details";
                viewDetailsButton.setAttribute("aria-expanded", "false");
                return;
            }
            // Create expanded patient details row
            const detailRow = document.createElement("tr");
            detailRow.classList.add("patient-details-row");

            const detailCell = document.createElement("td");
            detailCell.colSpan = 7;

            const details = document.createElement("div");
            details.classList.add("expanded-details");

            // Identify the patient within the expanded details
            const patientHeading = document.createElement("h4");
            patientHeading.classList.add("expanded-patient-heading");

            patientHeading.textContent =
                patient.firstName + " " + patient.lastName +
                " - Patient ID: " + patient.patientId;

            details.appendChild(patientHeading);

            // Group expanded patient details into sections
            const detailGroups = [
                {
                    title: "Personal & Contact Details",
                    fields: [
                        ["Date of Birth", patient.dateOfBirth],
                        ["Mobile", patient.mobile],
                        ["Email", patient.email]
                    ]
                },
                {
                    title: "Clinical Information",
                    fields: [
                        ["Height", patient.height != null ? patient.height + " cm" : "Not recorded"],
                        ["Weight", patient.weight != null ? patient.weight + " kg" : "Not recorded"],
                        ["Health Info", patient.healthInfo]
                    ]
                }
            ];

            detailGroups.forEach(function (group) {
                const section = document.createElement("div");
                section.classList.add("detail-group");

                const heading = document.createElement("h4");
                heading.textContent = group.title;
                section.appendChild(heading);

                group.fields.forEach(function (field) {
                    const paragraph = document.createElement("p");
                    const label = document.createElement("strong");

                    label.textContent = field[0] + ": ";
                    paragraph.appendChild(label);
                    paragraph.appendChild(
                        document.createTextNode(field[1] || "Not recorded")
                    );

                    section.appendChild(paragraph);
                });

                details.appendChild(section);
            });
            detailCell.appendChild(details);
            detailRow.appendChild(detailCell);

            // Display the details underneath the selected patient
            patientRow.after(detailRow);

            // Update the button when details are expanded
            viewDetailsButton.textContent = "Hide Details";
            viewDetailsButton.setAttribute("aria-expanded", "true");

        });

    });

}

// Change the number of patient records displayed per page
recordsPerPageSelect.addEventListener("change", function () {
    recordsPerPage = this.value === "all"
        ? Math.max(1, patients.length)
        : Number(this.value);

    currentPage = 1;
    displayPatients();
});

// Go to the previous page
previousPage.addEventListener("click", function () {
    if (currentPage > 1) {
        currentPage--;
        displayPatients();
    }
});

// Go to the next page
nextPage.addEventListener("click", function () {
    currentPage++;
    displayPatients();
});


// Search patients automatically as the user types
manageId.addEventListener("input", function () {
    const searchTerm = manageId.value.trim().toLowerCase();

    matchingSearchIds = null;
    highlightedPatientId = null;
    recordManagementButtons.hidden = true;
    searchResult.textContent = "";
    editResult.textContent = "";
    deleteResult.textContent = "";

    if (searchTerm === "") {
        currentPage = 1;
        displayPatients();
        return;
    }

    matchingSearchIds = patients
        .filter(function (patient) {
            const fullName = (
                patient.firstName + " " + patient.lastName
            ).toLowerCase();

            return patient.patientId.toLowerCase().includes(searchTerm) ||
                patient.firstName.toLowerCase().includes(searchTerm) ||
                patient.lastName.toLowerCase().includes(searchTerm) ||
                fullName.includes(searchTerm);
        })
        .map(function (patient) {
            return patient.patientId;
        });

    currentPage = 1;
    displayPatients();
});

sortPatients.addEventListener("change", function () {
    currentPage = 1; // Reset to the first page when sorting changes
    displayPatients();

});


// Filter patient records when BMI category changes 
filterBmi.addEventListener("change", function () {
    currentPage = 1; // Reset to the first page when filtering changes
    displayPatients();

});

// Refresh patient records when the sex filter changes
filterSex.addEventListener("change", function () {
    currentPage = 1;
    displayPatients();
});

// Refresh patient records when the age range changes
filterAge.addEventListener("change", function () {
    currentPage = 1;
    displayPatients();
});

// Update patient statistics
function updateStatistics() {
    totalPatients.textContent = patients.length;

    // Get all male patients
    const malePatients = patients.filter(function (patient) {
        return patient.sex === "Male" && !isNaN(Number(patient.bmi));
    });

    // Calculate the total BMI of all male patients
    let totalMaleBmi = 0;

    malePatients.forEach(function (patient) {
        totalMaleBmi += Number(patient.bmi);
    });

    // Calculate average male BMI
    if (malePatients.length > 0) {
        const maleAverage = totalMaleBmi / malePatients.length;
        averageBmiMale.textContent = maleAverage.toFixed(1);

    } else {
        averageBmiMale.textContent = "0";
    }

    // Get all female patients
    const femalePatients = patients.filter(function (patient) {
        return patient.sex === "Female" && !isNaN(Number(patient.bmi));
    });

    // Calculate the total BMI of all female patients
    let totalFemaleBmi = 0;

    femalePatients.forEach(function (patient) {
        totalFemaleBmi += Number(patient.bmi);
    });

    // Calculate average female BMI 
    if (femalePatients.length > 0) {
        const femaleAverage = totalFemaleBmi / femalePatients.length;
        averageBmiFemale.textContent = femaleAverage.toFixed(1);
    } else {
        averageBmiFemale.textContent = "0";

    }

    // Count patients in each BMI category
    const underweightPatients = patients.filter(function (patient) {
        return patient.bmiCategory === "Underweight";
    }).length;

    underweightCount.textContent = underweightPatients;


    normalCount.textContent = patients.filter(function (patient) {
        return patient.bmiCategory === "Normal";
    }).length;

    overweightCount.textContent = patients.filter(function (patient) {
        return patient.bmiCategory === "Overweight";
    }).length;

    obeseCount.textContent = patients.filter(function (patient) {
        return patient.bmiCategory === "Obese";
    }).length;

    // Calculate the percentage of patients in each BMI category
    function calculatePercentage(count) {
        return patients.length === 0
            ? "0%"
            : ((count / patients.length) * 100).toFixed(1) + "% of patients";
    }

    document.getElementById("underweightPercentage").textContent = calculatePercentage(Number(underweightCount.textContent));
    document.getElementById("normalPercentage").textContent = calculatePercentage(Number(normalCount.textContent));
    document.getElementById("overweightPercentage").textContent = calculatePercentage(Number(overweightCount.textContent));
    document.getElementById("obesePercentage").textContent = calculatePercentage(Number(obeseCount.textContent));



    // Count female patients aged 50 or above
    female50Plus.textContent = patients.filter(function (patient) {
        return patient.sex === "Female" &&
            patient.dateOfBirth &&
            calculateAge(patient.dateOfBirth) >= 50;
    }).length;

}
displayPatients();
updateStatistics();

patientForm.addEventListener("submit", function (event) {
    // Prevent the form from refreshing the page on submission
    event.preventDefault();

    const patientId = document.getElementById("patientId").value.trim().replace(/\s+/g, "");
    const firstName = document.getElementById("firstName").value.trim();
    const lastName = document.getElementById("lastName").value.trim();
    const dateOfBirth = document.getElementById("dateOfBirth").value;

    // Convert height and weight values from string to number for calculations

    const height = Number(document.getElementById("height").value);
    const weight = Number(document.getElementById("weight").value);
    const sex = document.getElementById("sex").value;
    const mobile = document.getElementById("mobile").value;
    const email = document.getElementById("email").value.trim();
    const healthInfo = document.getElementById("healthInfo").value;

    // Validate patient details 
    // Check that the patient ID is unique, before adding or updating
    if (patientId === "") {
        alert("Patient ID is required.");
        document.getElementById("patientId").focus();
        return;
    }


    const duplicateId = patients.some(function (patient) {
        const savedId = patient.patientId.replace(/\s+/g, "").toLowerCase();

        return savedId === patientId.toLowerCase() &&
            patient.patientId !== editingPatientId;
    });

    if (duplicateId) {
        alert("Patient ID already exists. Please use a unique Patient ID.");
        document.getElementById("patientId").focus();
        return;
    }
    if (firstName.length < 2 || firstName.length > 20) {
        alert("First Name must be between 2 and 20 characters.");
        document.getElementById("firstName").focus();
        return;
    }

    if (lastName.length < 2 || lastName.length > 30) {
        alert("Last Name must be between 2 and 30 characters.");
        document.getElementById("lastName").focus();
        return;
    }

    // Allow letters, spaces, apostrophes and hyphens in names
    const namePattern = /^(?=.*[A-Za-z])[A-Za-z '-]+$/;

    if (!namePattern.test(firstName)) {
        alert("First Name can only contain letters, apostrophes, spaces and hyphens.");
        document.getElementById("firstName").focus();
        return;
    }

    if (!namePattern.test(lastName)) {
        alert("Last Name can only contain letters, apostrophes, spaces and hyphens.");
        document.getElementById("lastName").focus();
        return;
    }
    if (!Number.isFinite(height) || height < 30 || height > 200) {
        alert("Height must be between 30 and 200 cm.");
        document.getElementById("height").focus();
        return;
    }

    if (!Number.isFinite(weight) || weight < 1 || weight > 200) {
        alert("Weight must be between 1 and 200 kg.");
        document.getElementById("weight").focus();
        return;
    }
    // Check that the mobile number starts with 07 and contains 11 digits
    const mobilePattern = /^07[0-9]{9}$/;

    if (!mobilePattern.test(mobile)) {
        alert("Mobile number must start with '07' and be 11 digits long.");
        document.getElementById("mobile").focus();
        return;
    }

    // Check that the email follows a valid format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
        alert("Please enter a valid email address.");
        document.getElementById("email").focus();
        return;
    }

    // Validate date of birth and calculate age
    const dob = new Date(dateOfBirth + "T00:00:00");

    const currentDate = new Date();
    const currentLocalDate =
        currentDate.getFullYear() + "-" +
        String(currentDate.getMonth() + 1).padStart(2, "0") + "-" +
        String(currentDate.getDate()).padStart(2, "0");

    dateOfBirthInput.max = currentLocalDate;

    if (!dateOfBirth || Number.isNaN(dob.getTime())) {
        alert("Please enter a valid Date of Birth.");
        document.getElementById("dateOfBirth").focus();
        return;
    }

    if (dateOfBirth > currentLocalDate) {
        alert("Date of Birth cannot be in the future.");
        document.getElementById("dateOfBirth").focus();
        return;
    }

    const age = calculateAge(dateOfBirth);

    if (age < 0 || age > 120) {
        alert("Age must be between 0 and 120 years.");
        document.getElementById("dateOfBirth").focus();
        return;
    }
    // Convert height from cm to m and calculate BMI
    const heightInMetres = height / 100;
    const bmi = weight / (heightInMetres * heightInMetres);

    // Round BMI to one decimal place
    const roundedBmi = bmi.toFixed(1);

    let bmiCategory = "";

    // Use BMI before rounding to work out the correct category
    if (bmi < 18.5) {
        bmiCategory = "Underweight";
    } else if (bmi < 25) {
        bmiCategory = "Normal";
    } else if (bmi < 30) {
        bmiCategory = "Overweight";
    } else {
        bmiCategory = "Obese";
    }

    // Create a patient object with all validated patient details
    const patient = {
        patientId: patientId,
        firstName: firstName,
        lastName: lastName,
        dateOfBirth: dateOfBirth,
        age: age,
        height: height,
        weight: weight,
        bmi: roundedBmi,
        bmiCategory: bmiCategory,
        sex: sex,
        mobile: mobile,
        email: email,
        healthInfo: healthInfo
    };
    // Update the existing record when editing, otherwise add a new patient record to the patients array
    const patientWasEdited = editingPatientId !== null;

    if (editingPatientId !== null) {

        const patientIndex = patients.findIndex(function (patient) {
            return patient.patientId === editingPatientId;
        });

        if (patientIndex === -1) {
            alert("Patient no longer exists. The update cannot be saved.");
            return;
        }

        // Replace the existing patient record with the updated patient object in the patients array
        patients[patientIndex] = patient;

        editingPatientId = null;
        submitButton.textContent = "Add Patient";
        clearButton.hidden = false;
        formMessage.textContent = "Patient details updated successfully.";
        document.getElementById("viewRecordsLink").hidden = false;
        cancelEditButton.hidden = true;
        formHeading.textContent = "  Add Patient Record";
        formInstructions.textContent = "Enter patient details below to add a new record.";
        document.getElementById("patientId").disabled = false;
    } else {

        patients.unshift(patient);
        formMessage.textContent = "Patient added successfully.";
        document.getElementById("viewRecordsLink").hidden = false;

    }

    // Save patient records to Local Storage
    localStorage.setItem("patients", JSON.stringify(patients));

    // Clear the search after a successful patient update
    if (patientWasEdited) {
        manageId.value = "";
    }

    // Refresh the live search after adding or editing a patient
    manageId.dispatchEvent(new Event("input"));
    updateStatistics();

    // Reset the form fields after submission
    patientForm.reset();


});

// Allow Enter to trigger the patient search
manageId.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        event.preventDefault();
        searchButton.click();
    }
});

// Search for a patient by ID or name
searchButton.addEventListener("click", function () {
    recordManagementButtons.hidden = true;
    editResult.textContent = "";
    deleteResult.textContent = "";
    matchingSearchIds = null; // Clear the previous search results
    const idToFind = manageId.value.trim();

    // Find patients whose ID, first name, surname or full name matches the search
    const matchingPatients = patients.filter(function (patient) {
        const searchTerm = idToFind.toLowerCase();

        const fullName = (
            patient.firstName + " " + patient.lastName
        ).toLowerCase();

        return patient.patientId.toLowerCase() === searchTerm ||
            patient.firstName.toLowerCase() === searchTerm ||
            patient.lastName.toLowerCase() === searchTerm ||
            fullName === searchTerm;
    });

    if (matchingPatients.length > 1) {
        matchingSearchIds = matchingPatients.map(function (patient) {
            return patient.patientId;
        });

        searchResult.classList.remove("error");
        searchResult.textContent =
            matchingPatients.length + " patients match your search. " +
            "Their records are displayed in the table below. " +
            "Use a Patient ID to select a record for editing or deleting.";

        highlightedPatientId = null;
        recordManagementButtons.hidden = true;
        currentPage = 1;
        filterBmi.value = "all";

        displayPatients();
        return;
    }


    const foundPatient = matchingPatients.length === 1
        ? matchingPatients[0]
        : null;

    highlightedPatientId = foundPatient ? foundPatient.patientId : null;
    if (foundPatient) {
        matchingSearchIds = [foundPatient.patientId];
        currentPage = 1;
    }

    // Reset the BMI filter if it is hiding the searched patient
    if (foundPatient && filterBmi.value !== "all" &&
        foundPatient.bmiCategory !== filterBmi.value) {

        filterBmi.value = "all";
    }

    // Reset other filters if they hide the selected patient
    if (foundPatient) {
        filterSex.value = "all";
        filterAge.value = "all";
    }
    // Go to the page containing the searched patient
    if (foundPatient) {
        recordManagementButtons.hidden = false; // Show the edit and delete buttons when a patient is found
        currentPage = 1;
        let patientsToSearch = [...patients];

        // Apply the current BMI filter
        if (filterBmi.value !== "all") {
            patientsToSearch = patientsToSearch.filter(function (patient) {
                return patient.bmiCategory === filterBmi.value;
            });
        }

        // Apply the current sorting order
        if (sortPatients.value === "surnameAZ") {
            patientsToSearch.sort(function (a, b) {
                return a.lastName.localeCompare(b.lastName);
            });
        }

        if (sortPatients.value === "surnameZA") {
            patientsToSearch.sort(function (a, b) {
                return b.lastName.localeCompare(a.lastName);
            });
        }

        const patientIndex = patientsToSearch.findIndex(function (patient) {
            return patient.patientId === foundPatient.patientId;
        });

        if (patientIndex !== -1) {
            currentPage = Math.floor(patientIndex / recordsPerPage) + 1;
        }
    }

    displayPatients();

    if (foundPatient) {
        searchResult.classList.remove("error");

        searchResult.replaceChildren();

        const heading = document.createElement("strong");
        heading.textContent = "Patient found:";
        searchResult.appendChild(heading);

        const message = document.createElement("span");
        message.textContent = " " + foundPatient.patientId +
            " — " + foundPatient.firstName + " " + foundPatient.lastName +
            ". Use the buttons above to edit or delete this patient record.";

        searchResult.appendChild(message);


    } else {
        searchResult.classList.add("error");
        if (idToFind === "") {
            searchResult.textContent = "Please enter a Patient ID to search.";
        } else {
            searchResult.textContent = "Patient not found.";
        }
    }

});

// Delete the selected patient record after confirmation
deleteButton.addEventListener("click", function () {
    searchResult.textContent = "";
    editResult.textContent = "";


    const idToDelete = highlightedPatientId;

    // Validate that a patient ID has been entered before attempting to delete
    if (!idToDelete) {
        deleteResult.textContent = "Please search for and select a patient before deleting.";
        return;
    }

    // Find the array position of the patient that should be deleted
    const patientIndex = patients.findIndex(function (patient) {
        return patient.patientId.toLowerCase() === idToDelete.toLowerCase();

    });

    if (patientIndex === -1) {
        deleteResult.textContent = "Patient not found.";
        return;
    }

    // Ask the user to confirm that they want to delete the patient
    const patientToDelete = patients[patientIndex];

    const confirmDelete = confirm(
        "Are you sure you want to delete " +
        patientToDelete.firstName + " " + patientToDelete.lastName +
        " (ID: " + patientToDelete.patientId + ")?\n\n" +
        "This action cannot be undone."
    );

    if (!confirmDelete) {
        deleteResult.textContent = "Delete cancelled.";
        return;
    }

    // Remove one patient from the array at the identified position
    patients.splice(patientIndex, 1);

    // If the deleted patient is currently being edited, reset the form
    if (editingPatientId === patientToDelete.patientId) {
        editingPatientId = null;
        patientForm.reset();

        document.getElementById("patientId").disabled = false;
        submitButton.textContent = "Add Patient";
        cancelEditButton.hidden = true;
        clearButton.hidden = false;

        formHeading.textContent = "Add Patient Record";
        formInstructions.textContent = "Enter patient details below to add a new record.";
        formMessage.textContent = "";
    }

    // Hide the edit and delete buttons after deletion
    recordManagementButtons.hidden = true;

    // Save the updated patient records
    localStorage.setItem("patients", JSON.stringify(patients));

    // Refresh the live search after deleting a patient
    manageId.dispatchEvent(new Event("input"));

    updateStatistics();
    deleteResult.textContent = "Patient deleted successfully.";
});

// Edit an existing patient record by patient ID
editButton.addEventListener("click", function () {
    searchResult.textContent = "";

    deleteResult.textContent = "";
    formMessage.textContent = "";

    const idToEdit = highlightedPatientId;

    if (!idToEdit) {
        editResult.textContent = "Please search for and select a patient before editing.";
        return;
    }

    const foundPatient = patients.find(function (patient) {
        return patient.patientId.toLowerCase() === idToEdit.toLowerCase();
    });

    if (!foundPatient) {
        editResult.textContent = "Patient not found";
        return;

    }

    // Store the patient's ID so the submit event knows to edit the existing record instead of adding a new one
    editingPatientId = foundPatient.patientId;
    submitButton.textContent = "Update Patient";
    cancelEditButton.hidden = false;
    clearButton.hidden = true;
    formHeading.textContent = "  Edit Patient Record";
    formInstructions.textContent = "Edit the patient details below and click 'Update Patient' to save changes.";

    // Automatically scroll to the form for editing when a patient is found
    patientForm.scrollIntoView({ behavior: "smooth" });

    // Populate the form fields with the found patient's details for editing

    document.getElementById("patientId").value = foundPatient.patientId;
    document.getElementById("firstName").value = foundPatient.firstName;
    document.getElementById("lastName").value = foundPatient.lastName;
    document.getElementById("dateOfBirth").value = foundPatient.dateOfBirth;
    document.getElementById("height").value = foundPatient.height;
    document.getElementById("weight").value = foundPatient.weight;
    document.getElementById("sex").value = foundPatient.sex;
    document.getElementById("mobile").value = foundPatient.mobile;
    document.getElementById("email").value = foundPatient.email;
    document.getElementById("healthInfo").value = foundPatient.healthInfo;
    document.getElementById("patientId").disabled = true;
    editResult.textContent = "Patient details loaded into the form below. Make your changes and save.";
});

//Clears the form fields and gets rid of patient details updated message
patientForm.addEventListener("input", function () {
    formMessage.textContent = "";
});

//Cancel editing and reset the form to add a new patient
cancelEditButton.addEventListener("click", function () {    // Hide the View Patient Records link when cancelling

    document.getElementById("viewRecordsLink").hidden = true;
    editingPatientId = null;
    patientForm.reset();
    document.getElementById("patientId").disabled = false;
    submitButton.textContent = "Add Patient";
    cancelEditButton.hidden = true;
    clearButton.hidden = false;
    formHeading.textContent = "  Add Patient Record";
    formInstructions.textContent = "Enter patient details below to add a new record.";
    recordManagementButtons.hidden = true; // Hide the edit and delete buttons when cancelling edit
    formMessage.textContent = "Edit cancelled. You can now add a new patient.";
    editResult.textContent = "";
});

// Clear form fields and reset the form to add a new patient
clearButton.addEventListener("click", function () {
    patientForm.reset();
    document.getElementById("viewRecordsLink").hidden = true;
    formMessage.textContent = "Form cleared. You can now add a new patient.";
});
// Reset all search, filter and sorting options to show the full patient list
resetFiltersButton.addEventListener("click", function () {
    filterBmi.value = "all";
    filterSex.value = "all";
    filterAge.value = "all";
    sortPatients.value = "";
    manageId.value = "";
    matchingSearchIds = null;
    highlightedPatientId = null;
    recordManagementButtons.hidden = true;
    searchResult.textContent = "";


    if (editingPatientId !== null) {
        searchResult.textContent =
            "Filters reset. You are still editing a patient. Use Cancel Edit to return to Add Patient mode.";
    }
    editResult.textContent = "";
    deleteResult.textContent = "";
    currentPage = 1;
    displayPatients();
});

// Highlight the selected navigation link
const navigationLinks = document.querySelectorAll(".main-navigation a");

navigationLinks.forEach(link => {
    link.addEventListener("click", () => {
        navigationLinks.forEach(navLink => {
            navLink.classList.remove("active");
        });

        link.classList.add("active");
    });
});

// Navigate to the Add Patient form using the quick action
document.querySelector(".quick-add-button").addEventListener("click", function (event) {
    if (editingPatientId !== null) {
        event.preventDefault();
        alert("Please save or cancel your current edit before adding a new patient.");
        return;
    }

    navigationLinks.forEach(function (link) {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#add-patient") {
            link.classList.add("active");
        }
    });
});

// Export patient records to CSV
exportCsvButton.addEventListener("click", function () {

    // Start with a copy of all patient records
    let patientsToExport = [...patients];

    // Apply the current search results
    if (matchingSearchIds !== null) {
        patientsToExport = patientsToExport.filter(function (patient) {
            return matchingSearchIds.includes(patient.patientId);
        });
    }

    // Apply the selected BMI filter
    if (filterBmi.value !== "all") {
        patientsToExport = patientsToExport.filter(function (patient) {
            return patient.bmiCategory === filterBmi.value;
        });
    }

    // Apply the selected sex filter
    if (filterSex.value !== "all") {
        patientsToExport = patientsToExport.filter(function (patient) {
            return patient.sex === filterSex.value;
        });
    }

    // Apply the selected age range filter
    if (filterAge.value !== "all") {
        patientsToExport = patientsToExport.filter(function (patient) {
            if (!patient.dateOfBirth) {
                return false;
            }

            const age = calculateAge(patient.dateOfBirth);

            if (filterAge.value === "under18") {
                return age < 18;
            } else if (filterAge.value === "18-49") {
                return age >= 18 && age <= 49;
            } else if (filterAge.value === "50-64") {
                return age >= 50 && age <= 64;
            } else if (filterAge.value === "65plus") {
                return age >= 65;
            }

            return true;
        });
    }

    // Apply the current surname sorting
    if (sortPatients.value === "surnameAZ") {
        patientsToExport.sort(function (a, b) {
            return a.lastName.localeCompare(b.lastName);
        });
    }

    if (sortPatients.value === "surnameZA") {
        patientsToExport.sort(function (a, b) {
            return b.lastName.localeCompare(a.lastName);
        });
    }

    // Do not export if no patients match the current filters
    if (patientsToExport.length === 0) {
        alert("No patient records available to export.");
        return;
    }


    // Define the CSV column headings
    const csvHeaders = [
        "Patient ID",
        "First Name",
        "Surname",
        "Date of Birth",
        "Age",
        "Sex",
        "Height (cm)",
        "Weight (kg)",
        "BMI",
        "BMI Category",
        "Mobile",
        "Email",
        "Health Info"
    ];

    // Create a row for each patient
    const csvRows = patientsToExport.map(function (patient) {
        return [
            patient.patientId,
            patient.firstName,
            patient.lastName,
            patient.dateOfBirth,
            calculateAge(patient.dateOfBirth),
            patient.sex,
            patient.height,
            patient.weight,
            patient.bmi,
            patient.bmiCategory,
            patient.mobile,
            patient.email,
            patient.healthInfo
        ];

    });


    // Safely format each value for CSV
    function escapeCsv(value) {
        let text = String(value ?? "");

        // Prevent spreadsheet formulas from being executed
        if (/^[\s]*[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return '"' + text.replace(/"/g, '""') + '"';
    }

    // Combine headings and patient rows
    const csvContent = [csvHeaders, ...csvRows]
        .map(function (row) {
            return row.map(escapeCsv).join(",");
        })
        .join("\r\n");

    // Create the downloadable CSV file
    const csvFile = new Blob(["\uFEFF", csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const downloadUrl = URL.createObjectURL(csvFile);
    const downloadLink = document.createElement("a");

    downloadLink.href = downloadUrl;
    downloadLink.download = "patient-records.csv";

    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();

    URL.revokeObjectURL(downloadUrl);

});

// Prevent accidental changes to height and weight when scrolling
["height", "weight"].forEach(function (fieldId) {
    document.getElementById(fieldId).addEventListener("wheel", function () {
        this.blur();
    });
});
