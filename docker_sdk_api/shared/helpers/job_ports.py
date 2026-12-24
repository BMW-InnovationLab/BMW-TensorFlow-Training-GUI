# ports of the training apis and tensorboards, gui/nginx/default.conf only forwards to these
FIRST_JOB_PORT = 20000
LAST_JOB_PORT = 20999
JOB_PORTS = range(FIRST_JOB_PORT, LAST_JOB_PORT + 1)
