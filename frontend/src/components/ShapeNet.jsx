// 2D unfolded nets rendered as SVG for each shape.

function Sq({ x, y, s = 34, fill, stroke }) {
  return <rect x={x} y={y} width={s} height={s} fill={fill} stroke={stroke} strokeWidth="1.5" />;
}

export default function ShapeNet({ shape, size = 150 }) {
  const c = shape.color;
  const fill = c + "33";
  const stroke = c;
  const common = { width: size, height: size, viewBox: "0 0 150 150" };

  if (shape.net === "cube") {
    return (
      <svg {...common}>
        <Sq x={41} y={7} fill={fill} stroke={stroke} />
        <Sq x={7} y={41} fill={fill} stroke={stroke} />
        <Sq x={41} y={41} fill={fill} stroke={stroke} />
        <Sq x={75} y={41} fill={fill} stroke={stroke} />
        <Sq x={109} y={41} fill={fill} stroke={stroke} />
        <Sq x={41} y={75} fill={fill} stroke={stroke} />
      </svg>
    );
  }

  if (shape.net === "cylinder") {
    return (
      <svg {...common}>
        <circle cx={40} cy={30} r={20} fill={fill} stroke={stroke} strokeWidth="1.5" />
        <rect x={20} y={55} width={110} height={42} fill={fill} stroke={stroke} strokeWidth="1.5" />
        <circle cx={40} cy={120} r={20} fill={fill} stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }

  if (shape.net === "cone") {
    return (
      <svg {...common}>
        <path d="M75 20 A55 55 0 0 1 120 95 L75 75 Z" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <circle cx={55} cy={112} r={22} fill={fill} stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }

  if (shape.net === "pyramid") {
    return (
      <svg {...common}>
        <rect x={57} y={57} width={36} height={36} fill={fill} stroke={stroke} strokeWidth="1.5" />
        <polygon points="57,57 93,57 75,18" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <polygon points="93,57 93,93 132,75" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <polygon points="57,93 93,93 75,132" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <polygon points="57,57 57,93 18,75" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }

  if (shape.net === "prism") {
    return (
      <svg {...common}>
        <polygon points="20,55 40,20 60,55" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <rect x={20} y={55} width={110} height={40} fill={fill} stroke={stroke} strokeWidth="1.5" />
        <polygon points="20,95 40,130 60,95" fill={fill} stroke={stroke} strokeWidth="1.5" />
      </svg>
    );
  }

  // sphere — cannot be unfolded
  return (
    <svg {...common}>
      <circle cx={75} cy={75} r={45} fill={fill} stroke={stroke} strokeWidth="1.5" strokeDasharray="4 4" />
      <text x={75} y={80} textAnchor="middle" fontSize="11" fill={stroke} fontWeight="700">
        No flat net
      </text>
    </svg>
  );
}
