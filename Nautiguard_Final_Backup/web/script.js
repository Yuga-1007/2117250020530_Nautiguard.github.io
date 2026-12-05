const API_URL = "http://localhost:5050/api/latest";

const temperatureHistory = [];
const gasHistory = [];
const flameHistory = [];
const alertHistory = [];

let previousStatus = null;

async function updateDashboard() {
    const connection = document.getElementById("connection");

    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error("Sensor data unavailable");

        const data = await response.json();

        connection.textContent = "CONNECTED";
        connection.style.color = "#16a34a";

        document.getElementById("temperature").textContent =
            data.temperatureC + " °C";

        document.getElementById("humidity").textContent =
            data.humidityPercent + " %";

        document.getElementById("gas").textContent =
            data.mq2Raw;

        document.getElementById("flame").textContent =
            data.flameDetected ? "DETECTED" : "NOT DETECTED";

        const status = data.localStatus || "UNKNOWN";

        const statusElement =
            document.getElementById("hazardStatus");

        statusElement.textContent = status;

        const colors = {
            SAFE: "#16a34a",
            WARNING: "#d97706",
            HAZARD: "#ea580c",
            EMERGENCY: "#dc2626"
        };

        statusElement.style.color = colors[status] || "#64748b";

        document.getElementById("serverStatus").textContent = status;

        document.getElementById("hazardReason").textContent =
            data.localReason || "No additional information";

        document.getElementById("lastUpdate").textContent =
            "Last updated: " + new Date().toLocaleTimeString();

        document.getElementById("sensorData").textContent =
            JSON.stringify(data, null, 2);

        temperatureHistory.push(Number(data.temperatureC));
        gasHistory.push(Number(data.mq2Raw));
        flameHistory.push(data.flameDetected ? 1 : 0);

        if (temperatureHistory.length > 30) {
            temperatureHistory.shift();
            gasHistory.shift();
            flameHistory.shift();
        }

        drawSensorChart();

        if (previousStatus !== status) {
            addAlert(data, status);
            previousStatus = status;
        }

    } catch (error) {
        connection.textContent = "DISCONNECTED";
        connection.style.color = "red";

        document.getElementById("serverStatus").textContent = "WAITING";
        document.getElementById("hazardStatus").textContent = "WAITING";
        document.getElementById("hazardReason").textContent =
            "Unable to connect to the server.";

        document.getElementById("sensorData").textContent =
            "Waiting for sensor data...";
    }
}

function drawSensorChart() {
    const canvas = document.getElementById("sensorChart");
    const ctx = canvas.getContext("2d");

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    const left = 55;
    const right = 20;
    const top = 25;
    const bottom = 35;

    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
        const y = top + (chartHeight / 4) * i;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(width - right, y);
        ctx.stroke();
    }

    ctx.fillStyle = "#334155";
    ctx.font = "14px Arial";
    ctx.fillText("Sensor readings", left, 16);
    ctx.fillText("Recent samples", width / 2 - 45, height - 8);

    drawLine(ctx, temperatureHistory, left, top,
        chartWidth, chartHeight, 0, 60, "red");

    drawLine(ctx, gasHistory, left, top,
        chartWidth, chartHeight, 0, 4095, "blue");

    drawLine(ctx, flameHistory, left, top,
        chartWidth, chartHeight, 0, 1, "#e0b400");
}

function drawLine(ctx, values, left, top, chartWidth,
    chartHeight, minValue, maxValue, color) {

    if (values.length === 0) return;

    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;

    values.forEach((value, index) => {
        const x = left +
            (values.length === 1 ? 0 : (index / 29) * chartWidth);

        const normalized = Math.max(0, Math.min(1,
            (value - minValue) / (maxValue - minValue)));

        const y = top + chartHeight -
            normalized * chartHeight;

        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();
}

function addAlert(data, status) {
    alertHistory.unshift({
        time: new Date().toLocaleTimeString(),
        status: status,
        temperature: data.temperatureC,
        gas: data.mq2Raw,
        flame: data.flameDetected ? "DETECTED" : "NO"
    });

    if (alertHistory.length > 20) alertHistory.pop();

    displayAlertHistory();
}

function displayAlertHistory() {
    const tbody = document.getElementById("alertHistory");
    tbody.innerHTML = "";

    alertHistory.forEach(alert => {
        const row = document.createElement("tr");

        [
            alert.time,
            alert.status,
            alert.temperature + " °C",
            alert.gas,
            alert.flame
        ].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}

updateDashboard();
setInterval(updateDashboard, 2000);