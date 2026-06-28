export class ValidateError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'ValidateError'

    }
}


export class TaskCannotRetryableError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'TaskCannotRetryableError'

    }
}


