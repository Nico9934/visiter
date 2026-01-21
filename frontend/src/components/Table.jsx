'use client'

const cn = (...classes) => classes.filter(Boolean).join(' ')

function Table({ className, ...props }) {
    return (
        <div className="relative w-full overflow-x-auto">
            <table
                className={cn('w-full caption-bottom text-sm', className)}
                {...props}
            />
        </div>
    )
}

function TableHeader({ className, ...props }) {
    return (
        <thead
            className={cn('[&_tr]:border-b', className)}
            {...props}
        />
    )
}

function TableBody({ className, ...props }) {
    return (
        <tbody
            className={cn('[&_tr:last-child]:border-0', className)}
            {...props}
        />
    )
}

function TableRow({ className, ...props }) {
    return (
        <tr
            className={cn(
                'hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-200 dark:border-gray-800 transition-colors',
                className,
            )}
            {...props}
        />
    )
}

function TableHead({ className, ...props }) {
    return (
        <th
            className={cn(
                'h-10 px-4 text-left align-middle font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap',
                className,
            )}
            {...props}
        />
    )
}

function TableCell({ className, ...props }) {
    return (
        <td
            className={cn(
                'p-4 align-middle text-gray-900 dark:text-gray-100',
                className,
            )}
            {...props}
        />
    )
}

export default { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
