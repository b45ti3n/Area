package main

import (
    "context"
    "log"
    "net/http"
    "time"

    "github.com/danielgtaylor/huma/v2"
    "github.com/danielgtaylor/huma/v2/adapters/humago"
)

const version = "1.0.0"

var started = time.Now()

type StatusBody struct {
    Status    string    `json:"status" enum:"ok" doc:"Service status"`
    Version   string    `json:"version" doc:"Service version"`
    Timestamp time.Time `json:"timestamp" doc:"Server time (UTC)"`
    Uptime    float64   `json:"uptime" doc:"Uptime in seconds"`
}

type StatusOutput struct {
    Body StatusBody
}

// Swagger UI page (Huma's built-in docs page is Stoplight Elements, so we serve Swagger UI ourselves).
const swaggerPage = `<!doctype html><html><head><meta charset="utf-8"><title>AREA Server - Swagger UI</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({url: "/openapi.json", dom_id: "#ui"})</script></body></html>`

func main() {
    mux := http.NewServeMux()

    cfg := huma.DefaultConfig("AREA Server", version)
    cfg.Info.Description = "AREA backend spike"
    cfg.DocsPath = ""
    api := humago.New(mux, cfg)

    huma.Register(api, huma.Operation{
        OperationID: "get-status",
        Method:      http.MethodGet,
        Path:        "/status",
        Summary:     "Service health probe",
        Description: "Returns service status, uptime and version",
        Tags:        []string{"health"},
    }, func(ctx context.Context, _ *struct{}) (*StatusOutput, error) {
        return &StatusOutput{Body: StatusBody{
            Status:    "ok",
            Version:   version,
            Timestamp: time.Now().UTC(),
            Uptime:    time.Since(started).Seconds(),
        }}, nil
    })

    mux.HandleFunc("GET /docs", func(w http.ResponseWriter, r *http.Request) {
        w.Header().Set("Content-Type", "text/html; charset=utf-8")
        _, _ = w.Write([]byte(swaggerPage))
    })

    log.Fatal(http.ListenAndServe(":8084", mux))
}
