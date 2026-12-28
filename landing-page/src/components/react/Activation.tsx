import { useEffect, useState } from "react";
import "./Activation.css";

const MESSAGES = {
	loading: {
		title: "Activando tu cuenta",
		text: "Tarda unos segundos. No cierres esta ventana.",
	},
	success: {
		title: "¡Cuenta lista!",
		text: "Ya podés entrar a la app con tu correo y contraseña.",
	},
	error: {
		title: "No pudimos activarla",
		text: "Puede que el link haya vencido. Pedí otro desde el inicio de sesión de la app, en “Reenviar”.",
	},
};

export default function Activation({ token }: { token: string }) {
	const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

	useEffect(() => {
		if (!token) {
			setStatus("error");
			return;
		}

		fetch(import.meta.env.PUBLIC_API_URL + "/auth/activate", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ jwt: token }),
		})
			.then((res) => {
				if (res.status !== 200) setStatus("error");
				else setStatus("success");
			})
			.catch(() => setStatus("error"));
	}, [token]);

	const { title, text } = MESSAGES[status];

	return (
		<section className={`activation ${status}`} aria-live="polite">
			<div className="wave far" aria-hidden="true" />
			<div className="wave front" aria-hidden="true" />
			<div className="message">
				<h1>{title}</h1>
				<p>{text}</p>
			</div>
		</section>
	);
}
