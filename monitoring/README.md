# Local monitoring

This bundle installs Prometheus, Grafana, Loki, and Promtail into the existing
`k3d-skillverse` cluster. Resource requests and limits are kept small for a
local development machine. Loki storage is temporary, so collected logs are
lost if its pod is replaced. Do not expose Loki or Prometheus directly to the
public internet.

The app exposes `http_requests_total` and
`http_request_duration_seconds` at `/api/metrics`. Labels use the HTTP method
and Next.js route template, never query strings, user IDs, or other request
values. `/api/health` and `/api/metrics` are excluded from app traffic metrics
so Kubernetes probes and Prometheus scrapes do not skew the dashboard.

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

## Open Grafana

Keep this command running in a terminal:

```powershell
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

Open `http://localhost:3000` and sign in as `admin` with the password you
created above. In Grafana, choose **Dashboards → New → Import**, then upload
`monitoring/skillverse-dashboard.json`. The Prometheus data source is installed
by the chart; Loki is added as a second data source. Use **Explore → Loki** to
view logs collected by Promtail.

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
