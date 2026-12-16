import { roles, roleDefaults, type RolePalette } from "../../src/semantic";
export default function RolePaletteEditor({
  theme,
  value,
  onChange,
}: {
  theme: string;
  value?: RolePalette;
  onChange: (palette?: RolePalette) => void;
}) {
  return (
    <>
      <div className="role-colors role-heading" aria-hidden="true">
        <span>Role</span>
        <span>Fill</span>
        <span>Outline</span>
      </div>
      {roles.map((role) => {
        const pair = value?.[role] ?? roleDefaults(theme)[role];
        return (
          <div key={role} className="role-colors">
            <span>
              <i
                style={{
                  background: pair[0],
                  borderColor: pair[1],
                }}
              />
              {role}
            </span>
            {pair.map((color, i) => (
              <input
                key={i}
                type="color"
                title={role + (i ? " outline " : " fill ") + color}
                aria-label={role + (i ? " outline" : " fill")}
                value={color}
                onChange={(e) => {
                  const next: [string, string] = [...pair];
                  next[i] = e.target.value;
                  onChange({
                    ...value,
                    [role]: next,
                  });
                }}
              />
            ))}
          </div>
        );
      })}
      <button disabled={!value} onClick={() => onChange()}>
        Restore {theme} role colors
      </button>
    </>
  );
}
