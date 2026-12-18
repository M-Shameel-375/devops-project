# Local monitoring

This bundle installs Prometheus, Grafana, Loki, and Promtail into the existing
`k3d-skillverse` cluster. Resource requests and limits are kept small for a
local development machine. Kubernetes state and node-exporter metrics and
the chart's example dashboards are disabled; the project dashboard is imported
separately. Loki storage is temporary, so collected logs are lost if its pod
is replaced. Do not expose Loki or Prometheus directly to the public internet.

The app exposes `http_requests_total` and
`http_request_duration_seconds` at `/api/metrics`. Labels use the HTTP method
and Next.js route template, never query strings, user IDs, or other request
values. `/api/health` and `/api/metrics` are excluded from app traffic metrics
so Kubernetes probes and Prometheus scrapes do not skew the dashboard.
Prometheus is the sole default Grafana data source. The Loki chart's separate
datasource sidecar is disabled to avoid provisioning two defaults.

## Install

Run these commands from the repository root in PowerShell. Create the Grafana
password locally; do not put it in this repository or paste it into chat.
If `helm version` is not recognized, install Helm 3 using the
[official Windows instructions](https://helm.sh/docs/intro/install/) and open
a new terminal. Confirm `kubectl config current-context` is
`k3d-skillverse` before installing these charts.

```powershell
helm version
kubectl config current-context

helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update

kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -
$securePassword = Read-Host "Choose a Grafana admin password" -AsSecureString
$plainPassword = [System.Net.NetworkCredential]::new("", $securePassword).Password
kubectl create secret generic grafana-admin -n monitoring --from-literal=admin-user=admin --from-literal="admin-password=$plainPassword" --dry-run=client -o yaml | kubectl apply -f -
Remove-Variable plainPassword, securePassword

helm upgrade --install loki grafana/loki-stack --namespace monitoring --values monitoring/loki-stack-values.yaml
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --values monitoring/kube-prometheus-stack-values.yaml
kubectl apply -f monitoring/skillverse-servicemonitor.yaml
kubectl apply -f monitoring/skillverse-alert.yaml
```

Wait for pods and verify the scrape target:

```powershell
kubectl get pods -n monitoring
kubectl get servicemonitor,prometheusrule -n monitoring
kubectl get services -n monitoring
```

In a second terminal, check the Prometheus target at
`http://localhost:9090/targets`:

```powershell
kubectl port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090 -n monitoring
```

The `serviceMonitor/monitoring/skillverse/0` target should show **UP**.

## Start and test after a PC restart

Start Docker Desktop first, then open PowerShell in the repository. Starting
or restarting Windows does not require reinstalling Helm charts or recreating
Kubernetes Secrets. Do not delete the k3d cluster or its Docker container.

```powershell
Set-Location (git rev-parse --show-toplevel)
kubectl config current-context
docker ps -a --filter "name=k3d-skillverse-server-0" --format "table {{.Names}}`t{{.Status}}"
```

The context should be `k3d-skillverse`. If Docker shows the server container
as `Exited`, start it; if it is already `Up`, do not restart it:

```powershell
$state = docker inspect --format '{{.State.Status}}' k3d-skillverse-server-0
if ($state -eq "exited") { docker start k3d-skillverse-server-0 }
```

Wait for the Kubernetes API before running rollout, port-forward, or Helm
commands. The API can take a minute or two to initialize after Docker starts:

```powershell
$ready = $false
for ($i = 0; $i -lt 24; $i++) {
  $result = kubectl get --raw=/readyz --request-timeout=5s 2>$null
  if ($LASTEXITCODE -eq 0 -and $result -eq "ok") {
    $ready = $true
    break
  }
  Start-Sleep -Seconds 5
}
if (-not $ready) { throw "Kubernetes API is not ready. Open Docker Desktop and retry this check." }
Write-Output "Kubernetes API is ready."
```

Once it prints no error, check the node and wait for the app and Grafana:

```powershell
kubectl get nodes
kubectl get pods -n default -l app=skillverse
kubectl get pods -n monitoring
kubectl rollout status deployment/skillverse -n default --timeout=5m
kubectl rollout status deployment/monitoring-grafana -n monitoring --timeout=10m
```

The SkillVerse pods should be `1/1 Running`; Grafana should be `2/2 Running`.
Prometheus, Loki, Promtail, and Alertmanager should also be ready. A restart
count after reboot is not by itself a failure if the pods are ready.

Test the local website and health endpoint:

```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/health"
```

It should return `status: ok`. To make the metrics panels show recent traffic,
send a few requests to a read-only protected API route. HTTP `401` is expected
and still counts as a request:

```powershell
1..5 | ForEach-Object {
  curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8080/api/admin/overview
  Write-Output ''
}
Start-Sleep -Seconds 35
```

### Open Grafana and Prometheus

After the pods are ready, run this in a dedicated PowerShell window and leave
it open:

```powershell
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

Visit `http://localhost:3000`, sign in as `admin` with the Grafana password
you created, then open **SkillVerse HTTP Observability (Full)** and refresh
the dashboard. Set the time range to **Last 15 minutes**. Request and latency
panels should populate after the requests above; the 5xx rate shows zero when
there have been no server errors, while the 5xx-by-route panel may be empty.
CPU and memory panels require kubelet container metrics.

To confirm Prometheus is scraping the app, use a second PowerShell window:

```powershell
kubectl port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090 -n monitoring
```

Visit `http://localhost:9090/targets`; the `skillverse` targets should be
**UP**. If you also use the ngrok public URL, start its tunnel separately
after the local health check succeeds:

```powershell
ngrok http --domain=appliance-pastrami-transport.ngrok-free.dev 8080
```

### If a command fails immediately after startup

- `TLS handshake timeout` or failing `/readyz`: the Kubernetes API is not
  ready yet. Wait and rerun the readiness check; do not repeatedly restart
  Grafana or run Helm upgrades.
- Port-forward `502` or `connection refused`: wait until the node is `Ready`
  and Grafana is `2/2 Running`, then retry the port-forward.
- If Grafana is still not ready after ten minutes, inspect it with
  `kubectl describe pods -n monitoring -l app.kubernetes.io/name=grafana`
  and `kubectl logs deployment/monitoring-grafana -n monitoring -c grafana --tail=80`.

## Grafana restart troubleshooting

The Grafana container image may be distroless, so `kubectl exec ... -- env`
can fail because the image does not include shell utilities. The fatal error
was duplicate default data sources: the Loki chart and Prometheus chart both
marked a data source as default. The Loki chart's datasource sidecar is now
disabled; Prometheus remains the only default, and the Prometheus chart
provisions the Loki data source.

The values file disables Grafana's asynchronous plugin preinstall attempts
and raises Grafana's memory/CPU limits to allow startup on a small local
cluster. It also disables optional node/state exporters and chart example
dashboards to reduce work on the single-node cluster. Apply the updated values
from the `monitoring` directory:

```powershell
helm upgrade --install loki grafana/loki-stack --namespace monitoring --values .\loki-stack-values.yaml
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --values .\kube-prometheus-stack-values.yaml
kubectl rollout restart deployment/monitoring-grafana -n monitoring
kubectl rollout status deployment/monitoring-grafana -n monitoring --timeout=10m
kubectl get pods -n monitoring
kubectl logs deployment/monitoring-grafana -n monitoring -c grafana --tail=50
```

Grafana gets a five-minute liveness startup grace period because its initial
startup on this single-node cluster takes longer than its default probe delay.
The old Grafana pod remains during the rolling update until the new pod is
ready; that is expected.

If Grafana exits during datasource provisioning, confirm only Prometheus is
the default. Reapply the Loki chart values above to remove its datasource
ConfigMap, then restart Grafana.

Check whether the setting is present without entering the container:

```powershell
kubectl get deployment monitoring-grafana -n monitoring -o jsonpath="{.spec.template.spec.containers[?(@.name=='grafana')].env}"
```

The Grafana container should become ready with no repeated restarts. If it
still restarts, collect the current and previous logs plus pod events:

```powershell
kubectl logs deployment/monitoring-grafana -n monitoring -c grafana --previous --tail=100
kubectl describe pod -n monitoring -l app.kubernetes.io/instance=monitoring,app.kubernetes.io/name=grafana
```

If `kubectl` itself reports `TLS handshake timeout`, the Kubernetes API is
temporarily overloaded or unavailable; that is separate from Grafana's rollout.
Wait a minute and check readiness before retrying Helm:

```powershell
kubectl get --raw=/readyz --request-timeout=60s
docker stats --no-stream k3d-skillverse-server-0
```

If the API remains unavailable, restart only the k3d server container. This
briefly stops the local cluster; it does not delete the container or its data:

```powershell
docker restart k3d-skillverse-server-0
kubectl get --raw=/readyz --request-timeout=60s
```

After `/readyz` succeeds, apply the reduced Helm values again and check rollout
status.

## Open Grafana

Keep this command running in a terminal:

```powershell
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

Open `http://localhost:3000` and sign in as `admin` with the password you
created above. In Grafana, choose **Dashboards > New > Import**, then upload
`monitoring/skillverse-dashboard-full.json`. This dashboard has seven panels:
HTTP request rate, P95/P99 latency, 5xx rate, 5xx by route, CPU, memory, and
Loki logs. The Prometheus data source is installed by the chart; Loki is added
as a second data source. Use **Explore > Loki** to view logs collected by
Promtail.

The alert rule is named `SkillVerseHighHttp5xxRate`; it fires when more than 5%
of API requests return 5xx responses over a five-minute window, sustained for
two minutes. The alert is evaluated by Prometheus/Alertmanager; no external
notification destination is configured.

Use the app normally to populate the request and latency panels. The health
probe and metrics scrape endpoints are intentionally excluded. Prometheus
retains metrics for 24 hours, Grafana dashboards use a local 1 GiB volume, and
Loki logs are ephemeral.

## Remove the monitoring stack

```powershell
helm uninstall monitoring -n monitoring
helm uninstall loki -n monitoring
kubectl delete namespace monitoring
```
