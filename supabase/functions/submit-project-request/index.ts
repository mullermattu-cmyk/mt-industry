import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

interface RequestPayload {
  first_name: string;
  last_name: string;
  email: string;
  service: string;
  project_date?: string | null;
  description: string;
}

export default {
  fetch: withSupabase(
    { auth: "publishable" },
    async (req, ctx) => {
      if (req.method !== "POST") {
        return Response.json(
          { error: "Metodo non consentito." },
          { status: 405 }
        );
      }

      let body: RequestPayload;

      try {
        body = await req.json();
      } catch {
        return Response.json(
          { error: "Richiesta non valida." },
          { status: 400 }
        );
      }

      const firstName = body.first_name?.trim();
      const lastName = body.last_name?.trim();
      const email = body.email?.trim().toLowerCase();
      const service = body.service?.trim();
      const description = body.description?.trim();
      const projectDate = body.project_date || null;

      if (
        !firstName || firstName.length > 100 ||
        !lastName || lastName.length > 100 ||
        !email || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !service || service.length > 100 ||
        !description || description.length > 5000
      ) {
        return Response.json(
          { error: "Controlla i dati inseriti." },
          { status: 400 }
        );
      }

      if (
        projectDate !== null &&
        !/^\d{4}-\d{2}-\d{2}$/.test(projectDate)
      ) {
        return Response.json(
          { error: "La data non è valida." },
          { status: 400 }
        );
      }

      const { data, error } = await ctx.supabaseAdmin.rpc(
        "submit_project_request",
        {
          p_first_name: firstName,
          p_last_name: lastName,
          p_email: email,
          p_service: service,
          p_project_date: projectDate,
          p_description: description,
        }
      );

      if (error) {
        console.error("Errore salvataggio richiesta:", error);

        return Response.json(
          { error: "Non è stato possibile inviare la richiesta." },
          { status: 500 }
        );
      }

      if (data?.reason === "weekly_limit") {
        return Response.json(
          {
            success: false,
            error: "Hai già inviato due richieste negli ultimi 7 giorni."
          },
          { status: 429 }
        );
      }

      return Response.json({ success: true });
    }
  ),
};
