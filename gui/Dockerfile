# BMW TechOffice Munich
### STAGE 1: Build ###

FROM node:24-alpine AS builder

WORKDIR /ng-app

# Storing node modules on a separate layer will prevent unnecessary npm installs at each build
COPY package.json package-lock.json ./
# exact versions of the lockfile, no install scripts of dependencies
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY . .

# Build the angular app in production mode and store the artifacts in dist folder
RUN npx ng build


### STAGE 2: Setup ###

# runs as an unprivileged user
FROM nginxinc/nginx-unprivileged:stable-alpine

# Copy our default nginx config
COPY nginx/default.conf /etc/nginx/conf.d/

# From 'builder' stage copy over the artifacts in dist folder to default nginx public folder
COPY --from=builder /ng-app/dist /usr/share/nginx/html

USER 101

HEALTHCHECK CMD ["wget", "-q", "-Y", "off", "--spider", "http://127.0.0.1:4200/"]

CMD ["nginx", "-g", "daemon off;"]
