# SkillVerse live demo commands

## 1. Open PowerShell in the repository

```powershell
Set-Location 'C:\devops project\Skill-Verse-observability'
git status --short --branch
pnpm lint
pnpm test
```

## 2. Start Docker Desktop and wait for Docker

```powershell
Start-Process "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
$dockerReady = $false
for ($i = 0; $i -lt 24; $i++) {
  docker info *> $null
  if ($LASTEXITCODE -eq 0) {
    $dockerReady = $true
    break
  }
  Start-Sleep -Seconds 5
}
if (-not $dockerReady) { throw "Docker Desktop is not ready." }
```

## 3. Start the GitHub Actions self-hosted runner in a separate PowerShell window

```powershell
Set-Location 'C:\devops project\Skill-Verse-observability\actions-runner'
.\run.cmd
```

## 4. Start the local Kubernetes cluster and wait for its API

```powershell
Set-Location 'C:\devops project\Skill-Verse-observability'
kubectl config use-context k3d-skillverse
docker ps -a --filter "name=k3d-skillverse-server-0" --format "table {{.Names}}`t{{.Status}}"
$state = docker inspect --format '{{.State.Status}}' k3d-skillverse-server-0
if ($LASTEXITCODE -ne 0) { throw "k3d server container was not found." }
if ($state -eq "exited") { docker start k3d-skillverse-server-0 }
$apiReady = $false
for ($i = 0; $i -lt 24; $i++) {
  $result = kubectl get --raw=/readyz --request-timeout=5s 2>$null
  if ($LASTEXITCODE -eq 0 -and $result -eq "ok") {
    $apiReady = $true
    break
  }
  Start-Sleep -Seconds 5
}
if (-not $apiReady) { throw "Kubernetes API did not become ready." }
kubectl get nodes -o wide
```

## 5. Verify the app, Grafana, and monitoring pods

```powershell
kubectl rollout status deployment/skillverse -n default --timeout=5m
kubectl rollout status deployment/monitoring-grafana -n monitoring --timeout=10m
kubectl get pods -n default -l app=skillverse -o wide
kubectl get pods -n monitoring -o wide
kubectl get deployment skillverse -n default -o jsonpath="{.spec.template.spec.containers[0].image}"
Invoke-RestMethod 'http://localhost:8080/api/health' | ConvertTo-Json -Depth 5
curl.exe -fsS 'http://localhost:8080/api/metrics' | Select-String 'http_requests_total|http_request_duration_seconds'
```

## 6. Generate demo traffic and allow Prometheus to scrape it

```powershell
1..10 | ForEach-Object {
  curl.exe -sS -o NUL -w '%{http_code}' 'http://localhost:8080/api/admin/overview'
  Write-Output ''
}
Start-Sleep -Seconds 35
```

## 7. Start the Grafana port-forward in a separate PowerShell window

```powershell
Set-Location 'C:\devops project\Skill-Verse-observability'
kubectl port-forward svc/monitoring-grafana 3000:80 -n monitoring
```

## 8. Start the Prometheus port-forward in a separate PowerShell window

```powershell
Set-Location 'C:\devops project\Skill-Verse-observability'
kubectl port-forward svc/monitoring-kube-prometheus-prometheus 9090:9090 -n monitoring
```

## 9. Start the ngrok tunnel in a separate PowerShell window

```powershell
ngrok http --domain=appliance-pastrami-transport.ngrok-free.dev 8080
```

## 10. Verify the public app and health endpoint

```powershell
Invoke-RestMethod 'https://appliance-pastrami-transport.ngrok-free.dev/api/health' | ConvertTo-Json -Depth 5
Start-Process 'https://appliance-pastrami-transport.ngrok-free.dev'
```

## 11. Open monitoring pages

```powershell
Start-Process 'http://localhost:3000'
Start-Process 'http://localhost:9090/targets'
Start-Process 'http://localhost:9090/alerts'
```

## 12. Open the GitHub Actions run history

```powershell
Start-Process 'https://github.com/M-Shameel-375/devops-project/actions'
```

## Optional: inspect GitHub Actions with GitHub CLI

```powershell
gh auth status
gh run list --repo M-Shameel-375/devops-project --workflow cicd.yml --limit 5
$runId = Read-Host 'Enter the run ID'
gh run view $runId --repo M-Shameel-375/devops-project --log
```
