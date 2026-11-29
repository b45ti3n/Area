# GOlang

This poc runs a basic server in GO.

It implements a route /status that sends back a {"status: "ok"}

## Install dependencies

```bash
# Install the go compiler
sudo apt update
sudo apt install golang
```

```bash
# enter the working directory
cd src
```

```bash
# Install the go module dependencies
go mod tidy
```

## Launch

```bash
# Build the server
go build server.go
```

```bash
# Start the server
./server
```
