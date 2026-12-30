import express, { Application, Request, Response } from "express";
import cors from "cors";
import router from "./app/routes";
import globalErrorHandler from "./app/middlewares/globalErrorhandler";
import notFound from "./app/middlewares/notFound";
import config from "./app/config";

const app: Application = express();

const allowedOrigins = [
    "http://localhost:8080",
    "http://localhost:5173",
    "http://127.0.0.1:8080",
    "http://127.0.0.1:5173",
];

// extra origins (production frontend) come from env
[config.client_base_url, ...(process.env.CORS_ORIGINS ?? "").split(",")]
    .map((o) => o?.trim().replace(/\/$/, ""))
    .filter((o): o is string => !!o)
    .forEach((o) => allowedOrigins.push(o));

app.use(express.json());

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

app.use("/api/", router);


app.get('/', (req: Request, res: Response) => {
    res.json({ message: "application run successfully!!" });
});



//Global middleware
app.use(globalErrorHandler);

//Not Found
app.use(notFound);

export default app;
