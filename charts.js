export const drawBarChart = (canvas, data, options = {}) => {
  if (!canvas) return;
  const ctx = setup(canvas);
  const { width, height } = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  const values = data.map(item => Number(item.value ?? item.volume ?? item.sessions ?? 0));
  const max = Math.max(1, ...values);
  const gap = 10;
  const barWidth = Math.max(14, (width - gap * (data.length + 1)) / Math.max(1, data.length));

  drawGrid(ctx, width, height);
  data.forEach((item, index) => {
    const value = values[index];
    const barHeight = (height - 44) * (value / max);
    const x = gap + index * (barWidth + gap);
    const y = height - 26 - barHeight;
    roundRect(ctx, x, y, barWidth, barHeight, 8, options.color || "#B5F23A");
    ctx.fillStyle = "#8E938C";
    ctx.font = "11px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(item.label || "", x + barWidth / 2, height - 8);
  });
};

export const drawLineChart = (canvas, data, options = {}) => {
  if (!canvas) return;
  const ctx = setup(canvas);
  const { width, height } = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  drawGrid(ctx, width, height);
  if (data.length < 2) return;

  const values = data.map(item => Number(item.value || 0));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = data.map((item, index) => ({
    x: 18 + index * ((width - 36) / (data.length - 1)),
    y: height - 28 - ((Number(item.value) - min) / range) * (height - 52)
  }));

  ctx.strokeStyle = options.color || "#B5F23A";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  points.forEach((point, index) => (index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
  ctx.stroke();
  points.forEach(point => {
    ctx.fillStyle = "#F6F7F5";
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
};

export const drawDonutChart = (canvas, data) => {
  if (!canvas) return;
  const ctx = setup(canvas);
  const { width, height } = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  const total = data.reduce((acc, item) => acc + item.value, 0) || 1;
  let start = -Math.PI / 2;
  const colors = ["#B5F23A", "#F6F7F5", "#6E756B", "#2A2D29", "#9CD82E", "#DDFB83"];
  data.forEach((item, index) => {
    const slice = (item.value / total) * Math.PI * 2;
    ctx.strokeStyle = colors[index % colors.length];
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, Math.min(width, height) / 2 - 24, start, start + slice);
    ctx.stroke();
    start += slice;
  });
};

const setup = canvas => {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
};

const drawGrid = (ctx, width, height) => {
  ctx.strokeStyle = "rgba(246,247,245,.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const y = (height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(8, y);
    ctx.lineTo(width - 8, y);
    ctx.stroke();
  }
};

const roundRect = (ctx, x, y, width, height, radius, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
  }
  ctx.fill();
};
