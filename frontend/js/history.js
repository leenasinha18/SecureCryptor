const HISTORY_URL = "http://127.0.0.1:5000/api/history";

// --- LOAD HISTORY TABLE ---
async function loadHistory() {
  const token = localStorage.getItem("token");

  // Redirect if not logged in
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const res = await fetch(`${HISTORY_URL}/`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    const tbody = document.getElementById("historyTableBody");
    tbody.innerHTML = ""; // Clear previous rows

    if (res.ok) {
      if (data.length === 0) {
        tbody.innerHTML =
          '<tr><td colspan="5" class="text-center text-muted py-4">No history records found. Start encrypting!</td></tr>';
        return;
      }

      data.forEach((row) => {
        const tr = document.createElement("tr");

        // Format Date nicely
        const dateObj = new Date(row.timestamp);
        const dateStr =
          dateObj.toLocaleDateString() + " " + dateObj.toLocaleTimeString();

        // Color badges based on Operation Type
        const opBadge =
          row.operation_type === "encrypt"
            ? "bg-success"
            : "bg-warning text-dark";

        tr.innerHTML = `
            <td>${dateStr}</td>
            <td><span class="badge bg-primary">${row.method}</span></td>
            <td><span class="badge ${opBadge}">${row.operation_type.toUpperCase()}</span></td>
            <td>${row.input_type}</td>
            <td>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteItem(${
                  row.id
                })">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      // Token might be expired
      if (res.status === 401) {
        alert("Session expired. Please login again.");
        window.location.href = "login.html";
      }
    }
  } catch (err) {
    console.error(err);
    const tbody = document.getElementById("historyTableBody");
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-danger">Failed to load history. Is the server running?</td></tr>';
  }
}

// --- DELETE FUNCTION ---
async function deleteItem(id) {
  if (!confirm("Are you sure you want to delete this log?")) return;

  const token = localStorage.getItem("token");
  try {
    const res = await fetch(`${HISTORY_URL}/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      // Reload the table to show changes
      loadHistory();
    } else {
      const data = await res.json();
      alert(data.message || "Failed to delete item.");
    }
  } catch (err) {
    alert("Server Error: Could not delete item.");
  }
}

// Auto-load history when page opens
document.addEventListener("DOMContentLoaded", loadHistory);
