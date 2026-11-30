# Python 

This poc runs a basic server in Python.

It implements a route /status that sends back a {"status: "ok"}

## Install dependencies

```bash
# Install python3
sudo apt update
sudo apt install python3 python3-pip python3-venv
```

```bash
# enter the working directory
cd src
```

```bash
# Create a virtual environement for dependencies
python3 -m venv venv 
source venv/bin/activate 
```

```bash
# Install dependencies in the virtual environement
pip install -r requirements.txt
```

## Launch

```bash
fastapi dev server.py
```
