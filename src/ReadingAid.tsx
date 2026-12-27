export default function ReadingAid({
  kind,
  children,
}: {
  kind: string;
  children: React.ReactNode;
}) {
  switch (kind) {
    case "Diagram labelling":
      return (
        <div className="readingAid">
          <strong>Control jar · cross section</strong>
          <svg
            viewBox="0 0 340 172"
            aria-label="A cutting in sand inside a clay jar with an outer waterproof layer"
          >
            <path d="M40 36L55 146H189L204 36" stroke="#548ddf" strokeWidth="17" fill="#eac587" />
            <path d="M40 36L55 146H189L204 36" stroke="#a85933" strokeWidth="10" fill="none" />
            <path d="M122 82V15m0 28-26-20m26 10 24-20" stroke="#258568" strokeWidth="5" />
            <g fontSize="14" fill="currentColor">
              <text x="222" y="23">
                Cutting
              </text>
              <text x="234" y="91">
                Clay wall
              </text>
              <text x="232" y="140">
                8
              </text>
            </g>
            <path d="M151 20H219M197 86H230M199 135H230" stroke="currentColor" />
          </svg>
          {children}
        </div>
      );
    case "Flow-chart completion":
      return (
        <div className="readingAid">
          Select cuttings from one plant
          <br />↓<br />
          Assign jars and equal amounts of sand and water
          <br />↓<br />
          {children}
          <br />↓<br />
          Compare dry and rainy conditions
        </div>
      );
    case "Table completion":
      return (
        <table className="readingAid">
          <tbody>
            <tr>
              <th>Subject</th>
              <th>Evidence</th>
            </tr>
            <tr>
              <td>Ferry records</td>
              <td>{children}</td>
            </tr>
          </tbody>
        </table>
      );
    case "Summary completion":
      return <div className="readingAid">Discussion sometimes improved accuracy. {children}</div>;
    default:
      return <>{children}</>;
  }
}
