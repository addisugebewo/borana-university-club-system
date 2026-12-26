import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./PasswordInput.module.css";

// Place inside an inputWrapper. All other props go to the <input>.
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className={styles.eye}
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </>
  );
}
